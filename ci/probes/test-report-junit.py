"""Validate native runner JUnit before recording the tested source revision."""
from collections import Counter
import json
from pathlib import Path
import re
import sys
from xml.etree import ElementTree as ET


def read_report(path):
    data = path.read_bytes()
    if re.search(br"<!\s*(?:doctype|entity)", data, re.I):
        raise ValueError("Unexpected document type in JUnit")
    return ET.fromstring(data)


def verify(path, expected):
    root = read_report(path)
    for field in ("commit", "tree"):
        if field in root.attrib and root.get(field) != expected[field]:
            raise ValueError("Conflicting JUnit report " + field)
    if root.tag not in ("testsuite", "testsuites"):
        raise ValueError("Expected JUnit testsuite")
    children = {
        "testsuites": {"testsuite", "properties"},
        "testsuite": {"testsuite", "testcase", "properties", "system-out", "system-err"},
        "testcase": {"properties", "system-out", "system-err"},
        "properties": {"property"}, "property": set(), "system-out": set(), "system-err": set(),
    }
    cases = []
    for element in root.iter():
        if element.tag in ("failure", "error", "skipped", "disabled", "flakyFailure",
                           "flakyError", "rerunFailure", "rerunError"):
            raise ValueError("JUnit reports " + element.tag)
        for child in element:
            if child.tag not in children.get(element.tag, set()):
                raise ValueError(f"Unexpected JUnit {child.tag} under {element.tag}")
        if element.tag in ("testsuites", "testsuite"):
            for attr in ("failures", "errors", "skipped", "disabled", "retries", "flaky"):
                if element.get(attr, "0") != "0":
                    raise ValueError("JUnit reports " + attr)
            if "tests" in element.attrib and element.get("tests") != str(len(list(element.iter("testcase")))):
                raise ValueError("Incorrect JUnit test count")
        elif element.tag == "testcase":
            if element.get("status") not in (None, "passed", "SUCCESS", "PASSED"):
                raise ValueError("JUnit case did not pass")
            cases.append((element.get("name"), element.get("file")))
    registered = [(case["name"], case.get("file")) for case in expected["cases"]]
    if not cases or Counter(cases) != Counter(registered):
        raise ValueError("JUnit cases differ from registered executions: " + str(cases))
    root.set("commit", expected["commit"])
    root.set("tree", expected["tree"])
    ET.ElementTree(root).write(path, encoding="utf-8", xml_declaration=True)


if __name__ == "__main__":
    path = Path(sys.argv[1])
    if sys.argv[2:] == ["--list"]:
        print(json.dumps([{"file": case.attrib["file"], "title": case.attrib["name"]}
                          for case in read_report(path).iter("testcase")]))
    else:
        verify(path, json.load(sys.stdin))

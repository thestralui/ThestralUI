#include <arpa/inet.h>
#include <err.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/socket.h>
#include <sys/un.h>
#include <unistd.h>

#define INVENTORY_DIR "/Users/AI-Test/bs-test/a107/ops/studio-tools/native-timing-budgets"
#define MAX_BYTES (8 * 1024 * 1024)

static int decimal(const char *value) {
    return value && *value && strlen(value) <= 19 && value[strspn(value, "0123456789")] == '\0';
}

static int allowed_socket(const char *path) {
    const char prefix[] = INVENTORY_DIR "/local-";
    const char *managed = getenv("STUDIO_NATIVE_TIMING_BUDGETS_LISTENER");
    if (strcmp(path, INVENTORY_DIR "/inventory.sock") == 0) return 1;
    if ((managed && strcmp(managed, "1") == 0) || strncmp(path, prefix, sizeof(prefix) - 1) != 0)
        return 0;
    const char *pid = path + sizeof(prefix) - 1;
    size_t digits = strspn(pid, "0123456789");
    return digits > 0 && digits <= 10 && strcmp(pid + digits, ".sock") == 0;
}

int main(int argc, char **argv) {
    if (argc != 3 || !decimal(argv[2]) || strlen(argv[2]) > 10 ||
        (strcmp(argv[1], "group") && strcmp(argv[1], "contenders") && strcmp(argv[1], "leftovers")))
        errx(64, "unsupported native-timing-budgets measurement request");
    const char *operation = argv[1], *pid = argv[2];

    const char *run = getenv("GITHUB_RUN_ID"), *attempt = getenv("GITHUB_RUN_ATTEMPT");
    struct sockaddr_un address = {.sun_family = AF_UNIX};
    const char *path = getenv("STUDIO_NATIVE_TIMING_BUDGETS_INVENTORY_SOCKET");
    if (!path) path = INVENTORY_DIR "/inventory.sock";
    if (!allowed_socket(path)) errx(1, "untrusted native-timing-budgets inventory socket");
    if (strlcpy(address.sun_path, path, sizeof(address.sun_path)) >= sizeof(address.sun_path))
        errx(1, "inventory socket path too long");

    int fd = socket(AF_UNIX, SOCK_STREAM, 0);
    if (fd < 0 || connect(fd, (struct sockaddr *)&address, sizeof(address)) < 0)
        err(1, "connect to native-timing-budgets inventory");
    FILE *stream = fdopen(fd, "r+");
    if (!stream || fprintf(stream, "%s %s %s %s\n", operation, pid, decimal(run) ? run : "0",
                           decimal(attempt) ? attempt : "0") < 0 ||
        fflush(stream) || shutdown(fd, SHUT_WR) < 0)
        err(1, "send native-timing-budgets request");

    uint32_t header;
    if (fread(&header, sizeof(header), 1, stream) != 1) errx(1, "native-timing-budgets inventory refused");
    size_t size = ntohl(header);
    if (!size || size > MAX_BYTES) errx(1, "invalid native-timing-budgets inventory length");
    char *data = malloc(size);
    if (!data) err(1, "allocate native-timing-budgets inventory");
    if (fread(data, 1, size, stream) != size || fgetc(stream) != EOF || ferror(stream))
        errx(1, "incomplete native-timing-budgets inventory");
    if (fwrite(data, 1, size, stdout) != size || fflush(stdout)) err(1, "write native-timing-budgets inventory");
    free(data);
    return 0;
}

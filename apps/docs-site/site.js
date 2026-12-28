const navigation = document.querySelector('.mobile-nav')
if (navigation) {
  const desktop = matchMedia('(min-width: 850px)')
  const resize = () => {
    navigation.open = desktop.matches
  }
  resize()
  desktop.addEventListener('change', resize)
  const groups = [...navigation.querySelectorAll('.nav-group')]
  const initial = groups.map((group) => group.open)
  document.getElementById('nav-filter').addEventListener('input', (event) => {
    const query = event.target.value.trim().toLowerCase()
    let count = 0
    groups.forEach((group, index) => {
      const items = [...group.querySelectorAll('li')]
      items.forEach((item) => {
        item.hidden = !item.textContent.toLowerCase().includes(query)
      })
      const found = items.filter((item) => !item.hidden).length
      group.hidden = found === 0
      group.open = query ? found > 0 : initial[index]
      count += found
    })
    document.getElementById('filter-status').hidden = count > 0
  })
}

document.querySelector('[data-copy]')?.addEventListener('click', async (event) => {
  const button = event.currentTarget
  const source = document.getElementById(button.dataset.copy)
  const feedback = document.getElementById('copy-status')
  try {
    await navigator.clipboard.writeText(source.textContent)
    button.textContent = 'Copied'
    feedback.textContent = 'Example copied.'
  } catch {
    const range = document.createRange()
    range.selectNodeContents(source)
    const selection = window.getSelection()
    selection.removeAllRanges()
    selection.addRange(range)
    button.textContent = 'Code selected'
    feedback.textContent = 'Example selected. Use your device’s copy command.'
  }
})

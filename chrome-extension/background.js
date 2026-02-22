// background.js – toolbar click sends toggle message to the active tab

chrome.action.onClicked.addListener(async (tab) => {
  // Can't inject into chrome:// or extension pages
  if (!tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('chrome-extension://')) return

  try {
    // Make sure content script is injected first
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ['content.js'],
    })
  } catch (e) {
    // Already injected – that's fine
  }

  // Send toggle message
  chrome.tabs.sendMessage(tab.id, { type: 'BSIB_TOGGLE' })
})

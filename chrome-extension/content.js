// content.js – injects a persistent sidebar into EVERY webpage

(function () {
  if (document.getElementById('bsib-root')) return

  const wrapper = document.createElement('div')
  wrapper.id = 'bsib-root'
  wrapper.style.cssText = [
    'position:fixed',
    'top:0',
    'right:0',
    'width:430px',
    'height:100vh',
    'z-index:2147483647',
    'transform:translateX(100%)',
    'transition:transform 0.3s cubic-bezier(0.4,0,0.2,1)',
    'box-shadow:-8px 0 40px rgba(0,0,0,0.7)',
  ].join(';')

  const iframe = document.createElement('iframe')
  iframe.id = 'bsib-iframe'
  iframe.src = chrome.runtime.getURL('sidebar.html')
  iframe.allow = 'clipboard-write'
  iframe.style.cssText = 'width:100%;height:100%;border:none;display:block;'

  wrapper.appendChild(iframe)
  document.body.appendChild(wrapper)

  // Listen for toggle from background.js
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg.type === 'BSIB_TOGGLE') {
      const hidden = wrapper.style.transform === 'translateX(100%)'
      wrapper.style.transform = hidden ? 'translateX(0)' : 'translateX(100%)'
    }
  })

  // Listen for hide message from sidebar iframe
  window.addEventListener('message', (e) => {
    if (e.data?.type === 'BSIB_HIDE') {
      wrapper.style.transform = 'translateX(100%)'
    }
  })
})()

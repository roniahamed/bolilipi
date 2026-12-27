const notice = document.querySelector('[role=status]')
document.querySelector('button').onclick = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({audio:true})
    stream.getTracks().forEach(track => track.stop())
    notice.textContent = 'Ready! Return to your chat, click the text box and open BoliLipi again.'
  } catch {
    notice.textContent = 'Check microphone access in Chrome and your system settings, then try again.'
  }
}

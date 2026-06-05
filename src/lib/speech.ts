export function speakHazardWarning(hazardType: string, hazardName: string) {
  if (!("speechSynthesis" in window)) {
    return;
  }

  window.speechSynthesis.cancel();

  const message = new SpeechSynthesisUtterance(
    `Warning. ${hazardType} hazard zone ahead. ${hazardName}. Please slow down and drive carefully.`,
  );
  message.rate = 0.92;
  message.pitch = 1;
  message.volume = 1;

  window.speechSynthesis.speak(message);
}

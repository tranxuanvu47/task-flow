import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class VoiceNotificationService {
  private synthesis: SpeechSynthesis;
  private voice?: SpeechSynthesisVoice;

  constructor() {
    this.synthesis = window.speechSynthesis;
    // Tìm giọng nói tiếng Việt nếu có
    window.speechSynthesis.onvoiceschanged = () => {
      const voices = this.synthesis.getVoices();
      this.voice = voices.find(v => v.lang.includes('vi')) || voices[0];
    };
  }

  speak(text: string) {
    if (!this.synthesis) return;
    const utterance = new SpeechSynthesisUtterance(text);
    if (this.voice) {
      utterance.voice = this.voice;
    }
    utterance.lang = 'vi-VN';
    utterance.rate = 1.0;
    this.synthesis.speak(utterance);
  }
}

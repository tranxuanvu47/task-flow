import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly STORAGE_KEY = 'taskflow-theme';

  isDarkMode = false;

  constructor() {
    this.init();
  }

  private init() {
    const saved = localStorage.getItem(this.STORAGE_KEY);
    if (saved !== null) {
      this.isDarkMode = saved === 'dark';
    } else {
      this.isDarkMode = window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    this.apply();

    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
      if (localStorage.getItem(this.STORAGE_KEY) === null) {
        this.isDarkMode = e.matches;
        this.apply();
      }
    });
  }

  toggle() {
    this.isDarkMode = !this.isDarkMode;
    this.apply();
    localStorage.setItem(this.STORAGE_KEY, this.isDarkMode ? 'dark' : 'light');
  }

  private apply() {
    if (this.isDarkMode) {
      document.body.classList.add('dark-theme');
    } else {
      document.body.classList.remove('dark-theme');
    }
  }
}

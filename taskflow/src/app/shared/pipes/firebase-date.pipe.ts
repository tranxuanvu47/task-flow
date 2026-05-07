// firebase-date.pipe.ts - Non-standalone pipe for NgModule
import { Pipe, PipeTransform } from '@angular/core';
import { Timestamp } from 'firebase/firestore';

@Pipe({
  name: 'firebaseDate',
  standalone: false
})
export class FirebaseDatePipe implements PipeTransform {
  transform(value: Timestamp | Date | any): string | null {
    if (!value) return null;
    
    try {
      let date: Date;
      if (value && typeof value.toDate === 'function') {
        date = value.toDate();
      } else if (value instanceof Date) {
        date = value;
      } else {
        return null;
      }
      
      return date.toLocaleDateString('vi-VN') + ' ' + 
             date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    } catch {
      return null;
    }
  }
}
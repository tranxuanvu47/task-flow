import { Pipe, PipeTransform } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { marked } from 'marked';

@Pipe({
  name: 'markdown',
  standalone: false
})
export class MarkdownPipe implements PipeTransform {
  constructor(private sanitizer: DomSanitizer) {
    // Configure marked options
    marked.setOptions({
      breaks: true,        // Convert line breaks to <br>
      gfm: true,          // GitHub flavored markdown
    });
  }

  transform(value: string | null | undefined): SafeHtml {
    if (!value || value.trim() === '') {
      return '';
    }

    try {
      // Parse markdown to HTML
      const html = marked.parse(value);
      
      // Handle both string and promise return types
      const htmlString = typeof html === 'string' ? html : '';
      
      // Sanitize and return safe HTML
      return this.sanitizer.bypassSecurityTrustHtml(htmlString);
    } catch (error) {
      console.error('[MarkdownPipe] Error parsing markdown:', error);
      return value;
    }
  }
}

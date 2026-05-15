import { Directive, ElementRef, Input, OnInit } from '@angular/core';
import { I18nService } from '../core/services/i18n.service';

@Directive({
  selector: '[translate]',
  standalone: true
})
export class TranslateDirective implements OnInit {
  @Input('translate') key: string = '';
  @Input() translateParams?: Record<string, string | number>;

  constructor(
    private el: ElementRef,
    private i18n: I18nService
  ) {}

  ngOnInit(): void {
    this.updateTranslation();
  }

  private updateTranslation(): void {
    const text = this.i18n.get(this.key, this.translateParams);
    this.el.nativeElement.textContent = text;
  }
}

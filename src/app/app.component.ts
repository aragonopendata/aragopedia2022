import { Component } from '@angular/core';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent {
  title = 'aragopool';

  onActivate() {
    // Solo hacer scroll automático en desktop, no en móvil
    if (window.innerWidth > 768) {
      window.scroll(0, 0);
    }
    // En móvil, permitir que el usuario mantenga su posición de scroll
  }

}

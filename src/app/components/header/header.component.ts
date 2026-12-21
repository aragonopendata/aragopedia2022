import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss']
})
export class HeaderComponent implements OnInit {

  /** Estado del menú móvil - controla si está abierto o cerrado */
  isMenuOpen: boolean = false;

  /** Estado de cada sección del acordeón móvil */
  accordionState = {
    datos: false,
    servicios: false,
    informacion: false
  };

  constructor() { }

  ngOnInit(): void {
    // Inicialización del componente
  }

  /**
   * Alterna el estado del menú móvil (abre si está cerrado, cierra si está abierto)
   */
  toggleMenu(): void {
    this.isMenuOpen = !this.isMenuOpen;
  }

  /**
   * Cierra el menú móvil
   */
  closeMenu(): void {
    this.isMenuOpen = false;
    // También cerrar todas las secciones del acordeón
    this.accordionState = {
      datos: false,
      servicios: false,
      informacion: false
    };
  }

  /**
   * Alterna el estado de una sección del acordeón móvil
   * @param section - La sección a alternar ('datos', 'servicios', 'informacion')
   */
  toggleAccordion(section: 'datos' | 'servicios' | 'informacion'): void {
    this.accordionState[section] = !this.accordionState[section];
  }

  /**
   * Cambia el tamaño de fuente de la aplicación
   * @param operator - '+' para zoom in, cualquier otro valor para zoom out
   */
  changeFont(operator: string): void {
    operator === '+'
      ? document.getElementsByTagName('body')[0].classList.add('zoomed')
      : document.getElementsByTagName('body')[0].classList.remove('zoomed');
  }
}

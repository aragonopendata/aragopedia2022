import { Component, OnInit, ViewChild, Output, EventEmitter, Input } from '@angular/core';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { AragopediaService } from '../aragopedia-tabla-datos/aragopediaService';
import { ComarcasComponent } from './location/comarcas/comarcas.component';
import { LocationComponent } from './location/location.component';
import { MunicipiosComponent } from './location/municipios/municipios.component';
import { ProvinciasComponent } from './location/provincias/provincias.component';
import { HttpClient, HttpHeaders } from "@angular/common/http";
import { catchError, map, timeout } from 'rxjs/operators';
import { ActivatedRoute, Router } from '@angular/router';
import { outputAst } from '@angular/compiler';
import { Observable, of } from 'rxjs';
import { StickyDirection } from '@angular/cdk/table';

@Component({
  selector: 'app-aragopedia-selector-temas',
  templateUrl: './aragopedia-selector-temas.component.html',
  styleUrls: ['./aragopedia-selector-temas.component.scss']
})
export class AragopediaSelectorTemasComponent implements OnInit {

  private isLoadingTema: boolean = false;
  private lastTemaLoaded: string = '';

  previousQuery: string = '';
  tipoZonaAbreviada!: string;

  constructor(private router: Router, private _route: ActivatedRoute, public aragopediaSvc: AragopediaService, private fb: FormBuilder, private http: HttpClient) { }

  @ViewChild(LocationComponent) location: any;

  lastRutaUsable: string = '';
  lastId: string = '';
  lastNombre: string = '';

  temp = undefined;

  formGroup!: FormGroup;

  queryTemas!: string;
  newQueryTemas!: string;
  temasControl = new FormControl('');
  selectedTema: any = '';
  displayTema!: string;

  @Input() selectedProvincia: any = '';
  @Input() selectedComarca: any = '';
  @Input() selectedMunicipio: any = '';
  @Input() selectedProvinciaNombre: any = '';
  @Input() selectedComarcaNombre: any = '';
  @Input() selectedMunicipioNombre: any = '';

  tipoLocalidad: any = '';
  error: boolean = false;
  errorTabla: boolean = false;
  firstLand: boolean = true

  unique: any;
  temas!: any;

  temasComunidad = [{}];
  temasProvincia = [{}];
  temasComarca = [{}];
  temasMunicipio = [{}];

  queryUrlWikiData!: string;

  queryUrlComarcasId!: string
  queryUrlMunicipiosId!: string;

  queryTabla: string = '';
  @Output() queryEmitter = new EventEmitter<String>();

  showTemas: any = [];
  temasActive: boolean = false;
  filteredTemas: any;

  submitted: boolean = false;
  loading: boolean = false;

  columnas: any;

  rutaLimpia!: any;
  displayZona: string = '';

  urlAnterior: string = '';
  URLparameters: any = [];


  ngOnInit(): void {
    console.log('=== SELECTOR TEMAS: ngOnInit ===');

    this.initForm();

    this._route.queryParams.subscribe(params => {  //DE AQUI LEES LOS PARAMETROS DE LA URL PARAMETROS URL
      console.log('📍 URL Params recibidos:', params);

      this.tipoLocalidad = params['tipo'];
      if (params['datos']) {
        this.rutaLimpia = params['datos'];
        console.log('📊 Ruta limpia desde URL:', this.rutaLimpia);
      } else {
        this.rutaLimpia = ''
        console.log('⚠️ No hay datos en la URL');

      }
      this.URLparameters = params

    });

    setTimeout(() => {
      console.log('⏰ Suscribiéndose al triggerSubmitObserver');
      this.aragopediaSvc.triggerSubmitObserver.subscribe((tipoZona: any) => {
        this.selectedTema = '';
        this.firstLand = true;
        this.submitFromChangeZona(tipoZona);
      });
    }, 1000);


  }

  submitFromChangeZona(datos: string) {
    console.log('=== SUBMIT FROM CHANGE ZONA ===');
    console.log('📥 Datos recibidos:', datos);
    console.log('🗺️ Location state:', {
      provincia: this.location?.provinciaSelected,
      comarca: this.location?.comarcaSelected,
      municipio: this.location?.municipioSelected
    });
  
    let selectedZonaNombre: string = '';
    
    if (datos == 'ComunidadAutonoma') {
      selectedZonaNombre = 'Aragón';
      this.tipoZonaAbreviada = "A";
      console.log('✅ Tipo: Comunidad Autónoma');
    } else if (this.location.provinciaSelected != '' && this.location.provinciaSelected != undefined) {
      this.tipoZonaAbreviada = "TP";
      selectedZonaNombre = this.location.provinciaSelected;
      console.log('✅ Tipo: Provincia -', selectedZonaNombre);
    } else if (this.location.comarcaSelected != '') {
      this.tipoZonaAbreviada = "TC";
      selectedZonaNombre = this.location.comarcaSelected;
      console.log('✅ Tipo: Comarca -', selectedZonaNombre);
    } else if (this.location.municipioSelected != '') {
      this.tipoZonaAbreviada = "TM";
      selectedZonaNombre = this.location.municipioSelected;
      console.log('✅ Tipo: Municipio -', selectedZonaNombre);
    }
    
    this.newQueryTemas = `https://opendata.aragon.es/sparql?default-graph-uri=&query=select+distinct+%3Fdataset+%3Fid+%3Fdsd+%3Fnombre++where+%7B%0D%0A+++%3Fobs+qb%3AdataSet+%3Fdataset.%0D%0A+++%3Fdataset+dct%3Aidentifier+%3Fid%3B%0D%0A+++++++++++++++++++qb%3Astructure+%3Fdsd.%0D%0A++++%3Fdsd+dc%3Atitle+%3Fnombre.%0D%0A++filter+(regex(%3Fid%2C+%22${this.tipoZonaAbreviada}%24%22)).%0D%0A+++%3Fobs+%3Chttp%3A%2F%2Fpurl.org%2Flinked-data%2Fsdmx%2F2009%2Fdimension%23refArea%3E+%3Chttp%3A%2F%2Fopendata.aragon.es%2Frecurso%2Fterritorio%2F${datos}%2F${this.fixNames(this.deleteSpace(selectedZonaNombre))}%3E.%0D%0A%7D+%0D%0A%0D%0A&format=application%2Fsparql-results%2Bjson&timeout=0&signal_void=on`;
  
    console.log('🔗 Query temas construida:', this.newQueryTemas);
  
    this.aragopediaSvc.getData(this.newQueryTemas).subscribe((data: any) => {
      console.log('📦 Respuesta de temas recibida:', data);
      console.log('📊 Número de temas:', data.results.bindings.length);
    
      this.showTemas = [];
      this.temas = data.results.bindings;
      this.showTemas = this.temas;
      this.filteredTemas = this.temas;
    
      // IMPORTANTE: Activar los temas solo si hay datos
      this.temasActive = this.temas && this.temas.length > 0;
      console.log('🎯 Temas activos:', this.temasActive);
      
      // Si hay datos previos en la URL, cargarlos automáticamente
      if (this.rutaLimpia && this.rutaLimpia !== '') {
        console.log('🚀 Cargando tema automático con ruta:', this.rutaLimpia);
        this.temaSelectedAuto(this.rutaLimpia);
      } else if (this.temas && this.temas.length > 0) {
        // ✅ NUEVO: Si no hay rutaLimpia, auto-seleccionar el primer tema
        console.log('🎯 Auto-seleccionando primer tema disponible');
        const primerTema = this.temas[0];
        
        // Actualizar el select
        this.selectedTema = primerTema.nombre.value;
        this.formGroup.patchValue({
          tema: this.selectedTema
        }, { emitEvent: false }); // emitEvent: false para evitar bucles
        
        // Cargar el tema automáticamente después de un pequeño delay
        setTimeout(() => {
          console.log('🚀 Cargando primer tema automáticamente:', primerTema.nombre.value);
          this.temaSelectedAuto(primerTema);
        }, 200);
      } else {
        console.log('⚠️ No hay temas disponibles');
      }
    });



    setTimeout(() => {
      console.log('⏰ Timeout ejecutándose después de cargar temas');
      console.log('🔍 Estado actual:', {
        selectedProvincia: this.selectedProvincia,
        selectedComarca: this.selectedComarca,
        selectedMunicipio: this.selectedMunicipio
      });
  
      if (this.selectedProvincia === undefined) { 
        this.selectedProvincia = '';
      }
  
      this.selectedProvincia = this.location.idProvincia;
      this.selectedComarca = this.location.idComarca;
      this.selectedMunicipio = this.location.idMunicipio;
  
      this.selectedMunicipioNombre = this.location.municipioSelected;
      this.selectedProvinciaNombre = this.location.provinciaSelected;
      this.selectedComarcaNombre = this.location.comarcaSelected;
  
      if (this.selectedProvincia !== '' && this.selectedProvincia !== undefined) {
        this.tipoLocalidad = 'provincia';
        this.rutaLimpia = this.rutaLimpia.replace('TC', 'TP').replace('TM', 'TP').replace('A', 'TP');
        this.displayZona = this.selectedProvinciaNombre;
        console.log('📍 Navegando a provincia:', this.selectedProvinciaNombre);
        this.router.navigate(['aragopedia'], { 
          queryParams: { 
            tipo: this.tipoLocalidad, 
            id: this.selectedProvincia, 
            datos: this.rutaLimpia 
          } 
        });
      } else if (this.selectedComarca !== '') {
        this.tipoLocalidad = 'comarca';
        this.rutaLimpia = this.rutaLimpia.replace('TP', 'TC').replace('TM', 'TC').replace('A', 'TC');
        this.displayZona = this.selectedComarcaNombre;
        console.log('📍 Navegando a comarca:', this.selectedComarcaNombre);
        this.router.navigate(['aragopedia'], { 
          queryParams: { 
            tipo: this.tipoLocalidad, 
            id: this.selectedComarca, 
            datos: this.rutaLimpia 
          } 
        });
      } else if (this.selectedMunicipio !== '') {
        this.tipoLocalidad = 'municipio';
        this.rutaLimpia = this.rutaLimpia.replace('TC', 'TM').replace('TP', 'TM').replace('A', 'TM');
        this.displayZona = this.selectedMunicipioNombre;
        console.log('📍 Navegando a municipio:', this.selectedMunicipioNombre);
        this.router.navigate(['aragopedia'], { 
          queryParams: { 
            tipo: this.tipoLocalidad, 
            id: this.selectedMunicipio, 
            datos: this.rutaLimpia 
          } 
        });
      } else if (this.selectedMunicipio == '' && selectedZonaNombre == 'Aragón' && this.selectedComarca == '') {
        this.tipoLocalidad = 'comunidad';
        this.rutaLimpia = this.rutaLimpia.replace('TC', 'A').replace('TP', 'A').replace('TM', 'A');
        this.displayZona = 'Aragón';
        console.log('📍 Navegando a comunidad: Aragón');
        this.router.navigate(['aragopedia'], { 
          queryParams: { 
            tipo: this.tipoLocalidad, 
            id: '2', 
            datos: this.rutaLimpia 
          } 
        });
      }
  
      console.log('📍 Display zona actualizada:', this.displayZona);
  
      this._route.queryParams.subscribe(params => {
        console.log('📋 Query params actualizados:', params);
  
        if (this.rutaLimpia !== '') {
          if (this.selectedProvincia !== '') {
            this.rutaLimpia = params['datos']?.replace('TC', 'TP').replace('TM', 'TP').replace('A', 'TP') || this.rutaLimpia;
            this.aragopediaSvc.tipoLocalidad = this.capitalizeString(this.tipoLocalidad);
          } else if (this.selectedComarca !== '') {
            this.rutaLimpia = params['datos']?.replace('TP', 'TC').replace('TM', 'TC').replace('A', 'TC') || this.rutaLimpia;
            this.aragopediaSvc.tipoLocalidad = this.capitalizeString(this.tipoLocalidad);
          } else if (this.selectedMunicipio !== '') {
            this.rutaLimpia = params['datos']?.replace('TC', 'TM').replace('TP', 'TM').replace('A', 'TM') || this.rutaLimpia;
            this.aragopediaSvc.tipoLocalidad = this.capitalizeString(this.tipoLocalidad);
          } else if (this.selectedMunicipio == '' && selectedZonaNombre == 'Aragón' && this.selectedComarca == '') {
            this.rutaLimpia = params['datos']?.replace('TC', 'A').replace('TP', 'A').replace('TM', 'A') || this.rutaLimpia;
            this.aragopediaSvc.tipoLocalidad = this.capitalizeString(this.tipoLocalidad);
          }
          
          if (this.router.url != this.urlAnterior) {
            this.urlAnterior = this.router.url;
            console.log('🔄 URL cambió, cargando tema:', this.rutaLimpia);
            this.temaSelectedAuto(this.rutaLimpia);
          }
        }
      });
  

    }, 500);
  }

  filterData(enteredData: any) {

    this.filteredTemas = this.showTemas.filter((item: any) => {
      return this.removeAccents(item.nombre.value.toLowerCase()).indexOf(this.removeAccents(enteredData.toLowerCase())) > -1

    })
  }

  removeAccents(str: any): any {
    const acentos: any = { 'á': 'a', 'é': 'e', 'í': 'i', 'ó': 'o', 'ú': 'u', 'Á': 'A', 'É': 'E', 'Í': 'I', 'Ó': 'O', 'Ú': 'U' };
    return str.split('').map((letra: any) => acentos[letra] || letra).join('').toString();
  }

  initForm() {
    console.log('🔧 Inicializando formulario');
    
    this.formGroup = this.fb.group({
      "tema": [this.selectedTema]
    });
    
    this.formGroup.get('tema')?.valueChanges.subscribe(response => {
      console.log('📝 Tema cambiado:', response);
      this.selectedTema = response;
      this.filterData(response);
      
      // Solo buscar y cargar el tema si fue un cambio manual (no programático)
      // y si el valor cambió realmente
      if (response && response !== '' && this.displayTema !== response) {
        console.log('🔍 Buscando tema completo para:', response);
        const temaCompleto = this.showTemas.find((t: any) => t.nombre.value === response);
        if (temaCompleto) {
          console.log('✅ Tema completo encontrado, cargando...');
          // Añadir un pequeño delay para evitar llamadas duplicadas
          setTimeout(() => {
            this.temaSelectedAuto(temaCompleto);
          }, 100);
        } else {
          console.warn('⚠️ No se encontró el tema completo');
        }
      }
    });
  }


  temaSelectedAuto(tema: any) {
    console.log('=== TEMA SELECTED AUTO ===');
    console.log('📥 Tema recibido:', tema);
    console.log('📚 Temas disponibles:', this.showTemas?.length || 0);
    
    // ✅ AÑADIDO: Determinar el ID del tema
    let temaId = '';
    if (tema.id) {
      temaId = tema.id.value;
    } else if (typeof tema === 'string') {
      temaId = tema;
    }
    
    // ✅ AÑADIDO: Verificar si ya estamos cargando este tema
    if (this.isLoadingTema) {
      console.warn('⚠️ Ya hay una carga en proceso, ignorando llamada duplicada');
      return;
    }
    
    if (this.lastTemaLoaded === temaId) {
      console.warn('⚠️ Este tema ya está cargado, ignorando llamada duplicada');
      return;
    }
    
    // ✅ AÑADIDO: Marcar que estamos cargando
    this.isLoadingTema = true;
    this.lastTemaLoaded = temaId;
    console.log('🔒 Bloqueando nuevas cargas para:', temaId);
    
    this.filteredTemas = this.showTemas;
    
    if (!this.showTemas || this.showTemas.length === 0) {
      console.warn('⚠️ No hay temas disponibles');
      this.firstLand = true;
      this.isLoadingTema = false; // ✅ Desbloquear
      return;
    }
  
    let nombreZona = "";
    let rutaUsable: string = '';
    let rutaLimpia = '/';
  
    this.loading = true;
    console.log('⏳ Loading activado');
  
    if (tema.id) {
      console.log('🔑 Tema tiene ID:', tema.id.value);
      rutaLimpia = '/' + tema.id.value;
      this.displayTema = tema.nombre.value;
      rutaUsable = tema.id.value.substring(tema.id.value.indexOf('/') + 1).replaceAll('/', '-');
    } else {
      console.log('📝 Procesando tema como string:', tema);
      rutaUsable = tema;
      
      this.showTemas.forEach((element: any) => {
        const elementRoute = element.id.value.substring(element.id.value.indexOf('/') + 1).replaceAll('/', '-');
        if (rutaUsable === elementRoute) {
          console.log('✅ Tema encontrado:', element.nombre.value);
          this.displayTema = element.nombre.value;
        }
      });
      
      let index = rutaUsable.indexOf('/');
      if (index !== -1) {
        rutaLimpia = '/' + rutaUsable.substring(index + 1).replaceAll('/', '-');
      } else {
        rutaLimpia = '/' + rutaUsable;
      }
      console.log('🔗 Ruta limpia construida:', rutaLimpia);
    }
  
    // Verificar si el tema existe en la lista
    let temaEncontrado = false;
    this.showTemas.forEach((element: any) => {
      let rutaElement = element.id.value.substring(element.id.value.indexOf('/') + 1).replaceAll('/', '-');
      if (rutaElement === rutaUsable) {
        temaEncontrado = true;
        this.firstLand = false;
      }
    });
  
    console.log('🔍 Tema encontrado en lista:', temaEncontrado);
  
    setTimeout(() => {
      if (rutaLimpia == '/') {
        console.warn('⚠️ Ruta limpia vacía, saliendo');
        this.loading = false;
        this.isLoadingTema = false; // ✅ Desbloquear
        return;
      }
  
      let query: string = 'select distinct ?refArea ?nameRefArea ';
      this.rutaLimpia = rutaLimpia.substring(1);
  
      let queryColumna: string = `https://opendata.aragon.es/sparql?default-graph-uri=&query=select+distinct+%3FcolUri+%3FtipoCol+str%28%3FnombreCol%29%0D%0A+where+%7B%0D%0A++%3Chttp%3A%2F%2Fopendata.aragon.es%2Frecurso%2Fiaest%2Fdataset${rutaLimpia}%3E+%3Chttp%3A%2F%2Fpurl.org%2Flinked-data%2Fcube%23structure%3E+%3Fdsd.%0D%0A++%3Fdsd+%3Chttp%3A%2F%2Fpurl.org%2Flinked-data%2Fcube%23component%3E+%3Fcol.%0D%0A++%3Fcol+%3FtipoCol+%3FcolUri.%0D%0A++%3FcolUri+rdfs%3Alabel+%3FnombreCol.%0D%0A%7D%0D%0A%0D%0ALIMIT+500%0D%0A&format=application%2Fsparql-results%2Bjson&timeout=0&signal_void=on`;
  
      console.log('🔗 Query columnas:', queryColumna);
  
      this.aragopediaSvc.getData(queryColumna).subscribe(data => {
        console.log('📦 Columnas recibidas:', data.results.bindings.length);
        this.columnas = data.results.bindings;
  
        let columnasCheckMesYAno: Array<any> = [];
        this.columnas.forEach((element: any) => {
          let nombreColumnaAux = element['callret-2'].value.replaceAll('%', 'porcentaje').replaceAll('-', '_').replaceAll('*', 'por').replaceAll(' ', '_').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[{(/,.)}]/g, '');
          query += '?' + nombreColumnaAux + ' as ' + '?' + nombreColumnaAux + ' ';
  
          columnasCheckMesYAno.push(nombreColumnaAux);
        });
  
        this.aragopediaSvc.changeColumnas(this.columnas);
  
        columnasCheckMesYAno.includes('mes_y_ano') ? query += '' : query += '?refPeriod (strafter(str(?refPeriod), "http://reference.data.gov.uk/id/year/") AS ?nameRefPeriod) ';
        query += 'where { \n';
        query += " ?obs qb:dataSet <http://opendata.aragon.es/recurso/iaest/dataset" + rutaLimpia + ">.\n";
        query += " ?obs <http://purl.org/linked-data/sdmx/2009/dimension#refPeriod> ?refPeriod.\n";
        query += " ?obs <http://purl.org/linked-data/sdmx/2009/dimension#refArea> ?refArea.\n";
        query += " ?refArea rdfs:label ?nameRefArea.";
        query += ' FILTER ( lang(?nameRefArea) = "es" ).\n';
  
        if (rutaLimpia.charAt(rutaLimpia.length - 1) != "A") {
          let tipoZona = "";
          if (this.selectedProvincia != '') {
            tipoZona = "Provincia";
            nombreZona = this.selectedProvinciaNombre;
          } else if (this.selectedComarca != '') {
            tipoZona = "Comarca";
            nombreZona = this.selectedComarcaNombre;
          } else if (this.selectedMunicipio != '') {
            tipoZona = "Municipio";
            nombreZona = this.selectedMunicipioNombre;
          }
          let uriPrefix = "<http://opendata.aragon.es/recurso/territorio/" + tipoZona + "/";
          query += "FILTER (?refArea IN (";
          query += uriPrefix + this.fixNames(this.deleteSpace(nombreZona)) + ">";
          query += ")).\n";
        }
  
        let icolumnas = 0;
        this.columnas.forEach((element: any) => {
          let nombreColumnaAux = element['callret-2'].value.replaceAll('%', 'porcentaje').replaceAll('-', '_').replaceAll('*', 'por').replaceAll(' ', '_').toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[{(/,.)}]/g, '');
          // Las dimensiones IAEST referencian conceptos KOS cuya etiqueta esta en
          // skos:prefLabel, pero unas pocas (mes-y-ano, ano-de-construccion,
          // cnae-ano, tamano-centro) traen el valor como literal. COALESCE toma la
          // etiqueta cuando existe y el valor en bruto cuando no, de modo que no hay
          // que mantener una lista de excepciones.
          if (element.colUri.value.indexOf("http://opendata.aragon.es/def/iaest/dimension") != -1) {
            icolumnas++;
            query += "OPTIONAL { ?obs <" + element.colUri.value + "> ?foo" + icolumnas + ".\n";
            query += " OPTIONAL { ?foo" + icolumnas + " skos:prefLabel ?label" + icolumnas + ". }\n";
            query += " BIND(COALESCE(?label" + icolumnas + ", ?foo" + icolumnas + ") AS ?" + nombreColumnaAux + ") } .\n";
          } else {
            query += "OPTIONAL {  ?obs <" + element.colUri.value + "> ?" + nombreColumnaAux + " } .\n";
          }
        });
  
        query += "} \n";
        query += "ORDER BY ASC(?refArea) ASC(?refPeriod)\n";
  
        if (query == this.previousQuery) {
          console.log('⚠️ Query duplicada, saliendo');
          this.loading = false;
          this.isLoadingTema = false; // ✅ Desbloquear
          return;
        }
        
        this.previousQuery = query;
        console.log('📝 Query final construida:', query);
        console.log('🔗 URL completa:', 'https://opendata.aragon.es/sparql?default-graph-uri=&query=' + encodeURIComponent(query) + '&format=application%2Fsparql-results%2Bjson&timeout=0&signal_void=on');
  
        this.sparql(query);
  
        this.loading = false;
  
        this.queryTabla = 'https://opendata.aragon.es/sparql?default-graph-uri=&query=' + encodeURIComponent(query) + '&format=application%2Fsparql-results%2Bjson&timeout=0&signal_void=on';
  
        console.log('📤 Enviando query al servicio');
        this.aragopediaSvc.change(this.queryTabla);
        console.log('✅ Query enviada al servicio');
  
        if (this.selectedTema != '') {
          // Lógica adicional si es necesario
        }
  
        this.selectedTema = '';
        this.firstLand = false;
        console.log('✅ firstLand cambiado a false');
        
        // ✅ AÑADIDO: Desbloquear después de completar
        setTimeout(() => {
          this.isLoadingTema = false;
          console.log('🔓 Desbloqueado para nuevas cargas');
        }, 500);
        
      }, error => {
        console.error('❌ Error obteniendo columnas:', error);
        this.loading = false;
        this.firstLand = true;
        this.isLoadingTema = false; // ✅ Desbloquear en caso de error
      });
  
      if (rutaLimpia !== '' && rutaLimpia !== undefined && this.selectedProvincia != '') {
        this.router.navigate(['aragopedia'], { 
          queryParams: { 
            tipo: this.tipoLocalidad, 
            id: this.selectedProvincia, 
            datos: this.rutaLimpia 
          } 
        });
      } else if (rutaLimpia !== '' && rutaLimpia !== undefined && this.selectedComarca != '') {
        this.router.navigate(['aragopedia'], { 
          queryParams: { 
            tipo: this.tipoLocalidad, 
            id: this.selectedComarca, 
            datos: this.rutaLimpia 
          } 
        });
      } else if (rutaLimpia !== '' && rutaLimpia !== undefined && this.selectedMunicipio != '') {
        this.router.navigate(['aragopedia'], { 
          queryParams: { 
            tipo: this.tipoLocalidad, 
            id: this.selectedMunicipio, 
            datos: this.rutaLimpia 
          } 
        });
      } else if (rutaLimpia !== '' && rutaLimpia !== undefined && this.selectedProvincia == '' && this.selectedComarca == '' && this.selectedMunicipio == '' && this.displayZona == 'Aragón') {
        this.router.navigate(['aragopedia'], { 
          queryParams: { 
            tipo: 'comunidad', 
            id: '2', 
            datos: this.rutaLimpia 
          } 
        });
      }
  
      this.aragopediaSvc.lastZona = this.deleteSpace(nombreZona);
      this.aragopediaSvc.tipoLocalidad = this.capitalizeString(this.tipoLocalidad);
      
      console.log('temaSelectedAuto completado');
    }, 1000);
  }
  
  sparql(query: any) {

    const httpOptions = {
      headers: new HttpHeaders({
        'Content-Type': 'application/json',
      })
    };

    this.http.get('your-url', httpOptions);

    let params = new URLSearchParams();
    params.append("query", ("https://opendata.aragon.es/sparql" + query));
    params.append("format", "json");

    this.http.get(('https://opendata.aragon.es/sparql?default-graph-uri=&query=' + encodeURIComponent(query) + '&format=application%2Fsparql-results%2Bjson&timeout=0&signal_void=on'), httpOptions).pipe(
      catchError(this.handleError<string>())
    ).subscribe((data: any) => {
      if (this.selectedTema != '') {
      }

      this.selectedTema = '';

      if (data.results.bindings.length === 0) {
        this.errorTabla = true;
        this.submitted = false;
      } else {
        this.errorTabla = false;

        this.submitted = false;
      }

    })

  }

  private handleError<T>(operation = 'operation', result?: T) {
    return (error: any): Observable<T> => {

      // TODO: send the error to remote logging infrastructure
      console.error(error); // log to console instead

      // TODO: better job of transforming error for user consumption
      //console.log(`${operation} failed: ${error.message}`);

      // Let the app keep running by returning an empty result.
      return of(result as T);
    };
  }

  correctWordInverse(name: string, word: string) {
    let str = name;
    if (str.startsWith(word + " ")) {
      return str.replace(new RegExp(word + ' ', 'g'), '') + " (" + word + ")";
    } else {
      return str;
    }
  }

  getAragopediaURIfromName(itemOrig: any, type: any) {
    let item = itemOrig;
    if (type == "Municipio") {
      item = this.correctWordInverse(item, "La");
      item = this.correctWordInverse(item, "El");
      item = this.correctWordInverse(item, "Las");
      item = this.correctWordInverse(item, "Los");
    }
    item = item.replace(new RegExp(' \/ ', 'g'), '/');
    if (item == "Beranuy") {
      item = "Veracruz";
    }
    if (item == "Torla-Ordesa") {
      item = "Torla";
    }
    if (item == "Monflorite Lascasas") {
      item = "Monflorite-Lascasas";
    }
    if (item == "Lascellas Ponzano") {
      item = "Lascellas-Ponzano";
    }
    item = item.replace(new RegExp(' ', 'g'), '_');
    return item;
  }

  capitalizeString(str: any): string {
    return str.replace(/\w\S*/g, function (txt: any) {

      const lowerTxt = txt.toLowerCase();

      if (lowerTxt === 'el' || lowerTxt === 'y' || lowerTxt === 'del' ||
        lowerTxt === 'de' || lowerTxt === 'las' || lowerTxt === 'la' || lowerTxt === 'los') {
          return lowerTxt;
      } else {
        return txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase();
      }
    });
  }

  fixNames(str: string): string {
    return str
      .replace('Bajo_Aragón_–_Caspe_/_Baix_Aragó_–_Casp', 'Bajo_Aragón-Caspe/Baix_Aragó-Casp')
      .replace('Andorra_–_Sierra_de_Arcos', 'Andorra-Sierra_de_Arcos')
      .replace('Bajo_Cinca_-_Baix_Cinca', 'Bajo_Cinca/Baix_Cinca')
      .replace('Matarraña_-_Matarranya', 'Matarraña/Matarranya')
      .replace('La_Litera_-_La_Llitera', 'La_Litera/La_Llitera')
      .replace('Gúdar_–_Javalambre', 'Gúdar-Javalambre')
      .replace('Hoya_de_Huesca_-_Plana_de_Uesca', 'Hoya_de_Huesca/Plana_de_Uesca')
      .replace('de_La', 'de_la')
      .replace('Beranuy', 'Veracruz')
      .replace('Torla-Ordesa', 'Torla')
      .replace('Monflorite Lascasas', 'Monflorite-Lascasas')
      .replace('Lascellas Ponzano', 'Lascellas-Ponzano')
      .replace('Aisa', 'Aínsa-Sobrarbe')
      .replace('Baélls', 'Baells')
      .replace('Camporrélls', 'Camporrells')
      .replace('Hoz_y_Costean', 'Hoz_y_Costeán')
      .replace('Jarque_de_Moncayo', 'Jarque')
      .replace('Sabiñán', 'Saviñán')
  }


  capitalAfterSlash(str: string): string {
    const index = str.indexOf('/');
    const replacement = str[index + 1].toUpperCase();
    return str.replace(str[index + 1], replacement);
  }

  capitalAfterHyphen(str: string): string {
    let newStr = str[0];
    for (let i = 0; i < str.length - 1; i++) {

      const char = str[i];
      if (char === '-') {
        newStr += str[i + 1].toUpperCase()
      } else {
        newStr += str[i + 1]
      }
    }
    return newStr;
  }

  deleteSpace(str: any): string {
    return str.split(' ').join('_');
  }

}
import { Routes } from '@angular/router';

// `title` y `data.description` alimentan SeoTitleStrategy (src/app/seo.ts).
export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home/home.component').then(m => m.HomeComponent)
  },
  {
    path: 'about',
    title: 'Acerca de',
    data: { description: 'Qué es Meshtastic y qué hace la comunidad Meshtastic México: misión, tecnología y cómo sumarte.' },
    loadComponent: () => import('./pages/about/about.component').then(m => m.AboutComponent)
  },
  {
    path: 'community',
    title: 'Comunidad',
    data: { description: 'Grupos locales, eventos y canales para conectar con la comunidad Meshtastic en México.' },
    loadComponent: () => import('./pages/community/community.component').then(m => m.CommunityComponent)
  },
  {
    path: 'network',
    title: 'Red en vivo',
    data: { description: 'Mapa y lista en vivo de los nodos Meshtastic en México: actividad, nodos por estado, telemetría y mensajes públicos.' },
    loadComponent: () => import('./pages/network/network.component').then(m => m.NetworkComponent)
  },
  {
    // Página propia de cada nodo: /network/node/9ee6b708 (ID hexadecimal sin "!")
    path: 'network/node/:id',
    title: 'Nodo',
    data: { description: 'Estado, telemetría, ubicación y mensajes de un nodo de la red Meshtastic de México.' },
    loadComponent: () => import('./pages/node-detail/node-detail.component').then(m => m.NodeDetailComponent)
  },
  {
    path: 'projects',
    title: 'Proyectos',
    data: { description: 'Proyectos de la comunidad Meshtastic en México y cómo registrar el tuyo.' },
    loadComponent: () => import('./pages/projects/projects.component').then(m => m.ProjectsComponent)
  },
  {
    path: 'guides',
    title: 'Guías',
    data: { description: 'Guías en español para empezar con Meshtastic: qué es, qué nodo comprar, primeros pasos, apps y MQTT.' },
    loadComponent: () => import('./pages/guides/guides.component').then(m => m.GuidesComponent),
    children: [
      {
        path: 'que-es-meshtastic',
        title: '¿Qué es Meshtastic? · Guías',
        data: { description: 'Qué es Meshtastic, cómo funciona una red mesh LoRa y para qué sirve, explicado en español.' },
        loadComponent: () => import('./pages/guides/que-es-meshtastic/que-es-meshtastic.component').then(m => m.QueEsMeshtasticComponent)
      },
      {
        path: 'comprar-nodo',
        title: '¿Qué nodo comprar? · Guías',
        data: { description: 'Placas y antenas recomendadas para empezar con Meshtastic en México (banda de 915 MHz) y dónde comprarlas.' },
        loadComponent: () => import('./pages/guides/comprar-nodo/comprar-nodo.component').then(m => m.ComprarNodoComponent)
      },
      {
        path: 'primeros-pasos',
        title: 'Primeros pasos · Guías',
        data: { description: 'Cómo instalar el firmware, configurar la región de 915 MHz y conectar tu nodo Meshtastic con la app.' },
        loadComponent: () => import('./pages/guides/primeros-pasos/primeros-pasos.component').then(m => m.PrimerosPasosComponent)
      },
      {
        path: 'apps',
        title: 'Apps · Guías',
        data: { description: 'Las apps de Meshtastic para Android, iOS, escritorio y web, y para qué sirve cada una.' },
        loadComponent: () => import('./pages/guides/apps/apps.component').then(m => m.AppsComponent)
      },
      {
        path: 'mqtt',
        title: 'MQTT · Guías',
        data: { description: 'Cómo conectar tu nodo Meshtastic al servidor MQTT para aparecer en el mapa de la red mexicana.' },
        loadComponent: () => import('./pages/guides/mqtt/mqtt.component').then(m => m.MqttComponent)
      },
    ]
  },
  {
    path: '**',
    redirectTo: ''
  }
];

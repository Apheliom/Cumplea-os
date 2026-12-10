/**
 * ============================================================================
 * THE ANDRI WORLD TOUR — ARCHIVO DE CONFIGURACIÓN CENTRALIZADO
 * ============================================================================
 */

window.TOUR_CONFIG = {
  honoreeName: "ANDRI",
  tourTitle: "THE ANDRI WORLD TOUR",
  tourSubtitle: "DANGEROUS • HISTORY • BIRTHDAY EDITION",
  tourDate: "18 DE DICIEMBRE • VIP EDITION",
  tourCity: "WORLDWIDE ARENA",
  passSerial: "MJ-VIP-1812-2026",

  soundEffects: {
    shutter: null,
    applause: null,
    heeHee: null,
    backstageVoice: "./audio/Dedicatoria.aac",
  },

  setlist: {
    act1: {
      title: "ACTO I: THE FAN FAVORITES",
      subtitle: "Cinco himnos legendarios para encender el estadio",
      tracks: [
        {
          id: "track-01",
          number: "01",
          actLabel: "ACTO I • THE FAN FAVORITES",
          title: "Jam",
          query: "Jam Michael Jackson",
          artistHint: "Michael Jackson",
          era: "dangerous",
          eraLabel: "DANGEROUS (1991)",
          bgImage: "./images/mj/mj-1.jpg",
          theme: {
            accent: "#f59e0b",
            overlay: "linear-gradient(135deg, rgba(120, 53, 15, 0.34), rgba(5, 5, 7, 0.72))",
            stageTag: "⚡ PYRO GOLD • DANGEROUS OPENER"
          },
          easterEgg: {
            id: "toaster",
            icon: "🎁",
            label: "Abrir Regalo #01",
            message: "¡BOING! Así salía Michael disparado desde abajo del escenario en Jam."
          },
          mjReference: "Dangerous Tour Opener: MJ salía disparado desde abajo del escenario (The Toaster) y permanecía inmóvil 2 minutos frente a 70,000 fans.",
          note: "Para arrancar este concierto contigo con toda la energía del mundo, mi amor. Así como en Jam todo empieza con un estallido imparable, desde que llegaste a mi vida encendiste cada uno de mis días con tu alegría y tu fuerza."
        },
        {
          id: "track-02",
          number: "02",
          actLabel: "ACTO I • THE FAN FAVORITES",
          title: "Billie Jean",
          query: "Billie Jean Michael Jackson",
          artistHint: "Michael Jackson",
          era: "thriller",
          eraLabel: "THRILLER (1982)",
          bgImage: "./images/mj/mj-2.jpg",
          theme: {
            accent: "#38bdf8",
            overlay: "linear-gradient(135deg, rgba(12, 74, 110, 0.34), rgba(5, 5, 10, 0.74))",
            stageTag: "🪩 MOTOWN 25 • SPOTLIGHT PLATEADO"
          },
          easterEgg: {
            id: "tiles",
            icon: "🎁",
            label: "Abrir Regalo #02",
            message: "¡Cada paso tuyo ilumina la pista como las baldosas de Billie Jean!"
          },
          mjReference: "Motown 25 (1983): Aquí nació el mítico Moonwalk, el guante blanco de lentejuelas y el sombrero fedora negro.",
          note: "Un clásico inmortal que detiene cualquier escenario, igual que tú cuando entras a un lugar y te robas todas las miradas. No importa cuántas canciones pasen ni cuántos años vengan, tú siempre vas a ser la estrella principal de mi vida."
        },
        {
          id: "track-03",
          number: "03",
          actLabel: "ACTO I • THE FAN FAVORITES",
          title: "Beat It",
          query: "Beat It Michael Jackson",
          artistHint: "Michael Jackson",
          era: "thriller",
          eraLabel: "THRILLER (1982)",
          bgImage: "./images/mj/mj-3.jpg",
          theme: {
            accent: "#ef4444",
            overlay: "linear-gradient(135deg, rgba(127, 29, 29, 0.36), rgba(5, 5, 7, 0.74))",
            stageTag: "🎸 RED LEATHER • ROCK & POP"
          },
          easterEgg: {
            id: "guitar",
            icon: "🎁",
            label: "Abrir Regalo #03",
            message: "⚡ ¡Chispas eléctricas de guitarra en pleno escenario!"
          },
          mjReference: "La icónica chaqueta roja con cierres y el solo de guitarra de Eddie Van Halen cambiaron la historia del pop y el rock.",
          note: "Pura adrenalina, guitarras y actitud imparable sobre el escenario, pero contigo aprendí que la verdadera fuerza está en el amor que nos tenemos. Pase lo que pase allá afuera, siempre vamos a superar cualquier reto tomados de la mano."
        },
        {
          id: "track-04",
          number: "04",
          actLabel: "ACTO I • THE FAN FAVORITES",
          title: "Smooth Criminal",
          query: "Smooth Criminal Michael Jackson",
          artistHint: "Michael Jackson",
          era: "bad",
          eraLabel: "BAD (1987)",
          bgImage: "./images/mj/mj-4.jpg",
          theme: {
            accent: "#60a5fa",
            overlay: "linear-gradient(135deg, rgba(30, 58, 138, 0.38), rgba(5, 5, 12, 0.74))",
            stageTag: "🎩 CLUB 30s • ANTI-GRAVITY 45°"
          },
          easterEgg: {
            id: "coin",
            icon: "🎁",
            label: "Abrir Regalo #04",
            message: "🪙 *Clink!* Moneda perfecta directo a la rockola del Club 30s."
          },
          mjReference: "El traje blanco estilo años 30 y la inclinación antigravedad de 45° patentada por el propio Michael Jackson.",
          note: "Estilo impecable de principio a fin, desafiando incluso la gravedad como en esta canción. Así me tienes tú, Andri: completamente enamorado, sin entender cómo logras hacer que todo a tu alrededor se vea tan perfecto con solo sonreír."
        },
        {
          id: "track-05",
          number: "05",
          actLabel: "ACTO I • THE FAN FAVORITES",
          title: "Thriller",
          query: "Thriller Michael Jackson",
          artistHint: "Michael Jackson",
          era: "thriller",
          eraLabel: "THRILLER (1982)",
          bgImage: "./images/mj/mj-5.jpg",
          theme: {
            accent: "#10b981",
            overlay: "linear-gradient(135deg, rgba(127, 29, 29, 0.32), rgba(6, 78, 59, 0.30), rgba(5, 5, 7, 0.75))",
            stageTag: "🧟 MIDNIGHT FOG • CLÍMAX ACTO I"
          },
          easterEgg: {
            id: "fullmoon",
            icon: "🎁",
            label: "Abrir Regalo #05",
            message: "🌕 ¡Auuuu! ¡Las luces de Thriller toman el estadio por unos segundos!"
          },
          mjReference: "El videoclip más famoso de la historia (14 minutos dirigidos por John Landis) y el álbum más vendido de todos los tiempos.",
          note: "El clímax absoluto del primer acto y una noche llena de magia que jamás se olvida. Contigo hasta las noches más oscuras se vuelven una aventura increíble, porque a tu lado todo da menos miedo y se disfruta el doble."
        }
      ]
    },
    act2: {
      title: "ACTO II: DEDICATED TO YOU",
      subtitle: "Cinco paradas íntimas bajo el reflector, dedicadas a ti, mi amor",
      tracks: [
        {
          id: "track-06",
          number: "06",
          actLabel: "ACTO II • DEDICATED TO YOU",
          title: "I'll Be There",
          query: "I'll Be There Jackson 5",
          artistHint: "Jackson",
          era: "jackson5",
          eraLabel: "JACKSON 5 (1970)",
          bgImage: "./images/mj/mj-6.jpg",
          theme: {
            accent: "#fb923c",
            overlay: "linear-gradient(135deg, rgba(124, 45, 18, 0.34), rgba(10, 7, 5, 0.74))",
            stageTag: "🕯️ MOTOWN WARMTH • ACÚSTICO"
          },
          easterEgg: {
            id: "lights",
            icon: "🎁",
            label: "Abrir Regalo #06",
            message: "✨ Miles de luces cálidas encendidas solo para ti, Andri."
          },
          mjReference: "En sus giras, Michael detenía el estadio completo para cantar un medley acústico recordando sus inicios con sus hermanos.",
          note: "Esta canción es mi promesa sincera para ti, mi amor: siempre voy a estar ahí para escucharte, cuidarte, celebrar tus logros y abrazarte cuando lo necesites. En cada paso y cada sueño, nunca vas a caminar sola."
        },
        {
          id: "track-07",
          number: "07",
          actLabel: "ACTO II • DEDICATED TO YOU",
          title: "Remember the Time",
          query: "Remember the Time Michael Jackson",
          artistHint: "Michael Jackson",
          era: "dangerous",
          eraLabel: "DANGEROUS (1991)",
          bgImage: "./images/mj/mj-7.jpg",
          theme: {
            accent: "#facc15",
            overlay: "linear-gradient(135deg, rgba(113, 63, 18, 0.36), rgba(8, 6, 4, 0.74))",
            stageTag: "🏺 GOLDEN DYNASTY • RECUERDOS"
          },
          easterEgg: {
            id: "goldsand",
            icon: "🎁",
            label: "Abrir Regalo #07",
            message: "🏺 Lluvia de oro egipcio por todos nuestros momentos inolvidables."
          },
          mjReference: "Ambientado en el Antiguo Egipto con Eddie Murphy e Iman, es uno de los cortometrajes más icónicos de la era Dangerous.",
          note: "Por cada risa, cada salida y cada recuerdo inolvidable que hemos construido juntos hasta hoy. Si pudiera volver en el tiempo mil veces, en todas volvería a elegirte y a vivir contigo cada instante."
        },
        {
          id: "track-08",
          number: "08",
          actLabel: "ACTO II • DEDICATED TO YOU",
          title: "The Way You Make Me Feel",
          query: "The Way You Make Me Feel Michael Jackson",
          artistHint: "Michael Jackson",
          era: "bad",
          eraLabel: "BAD (1987)",
          bgImage: "./images/mj/mj-8.jpg",
          theme: {
            accent: "#22d3ee",
            overlay: "linear-gradient(135deg, rgba(22, 78, 99, 0.36), rgba(5, 8, 15, 0.74))",
            stageTag: "💙 ELECTRIC BLUE • BAD ERA"
          },
          easterEgg: {
            id: "hearts",
            icon: "🎁",
            label: "Abrir Regalo #08",
            message: "💙 ¡Así late mi corazón cada vez que me sonríes!"
          },
          mjReference: "La camisa azul eléctrica abierta sobre camiseta blanca y esa coreografía llena de coquetería y ritmo.",
          note: "Por cómo iluminas mis días y por esa forma tan única y mágica en la que me haces sentir con solo mirarme. Tienes ese encanto que me hace sonreír sin darme cuenta cada vez que pienso en ti."
        },
        {
          id: "track-09",
          number: "09",
          actLabel: "ACTO II • DEDICATED TO YOU",
          title: "Man in the Mirror",
          query: "Man in the Mirror Michael Jackson",
          artistHint: "Michael Jackson",
          era: "bad",
          eraLabel: "BAD (1987)",
          bgImage: "./images/mj/mj-9.jpg",
          theme: {
            accent: "#fde68a",
            overlay: "linear-gradient(135deg, rgba(63, 63, 70, 0.30), rgba(9, 9, 11, 0.74))",
            stageTag: "✨ GOSPEL LIGHT • ESPERANZA"
          },
          easterEgg: {
            id: "mirror",
            icon: "🎁",
            label: "Abrir Regalo #09",
            message: "🪞 En el espejo siempre se refleja la mujer más increíble del mundo."
          },
          mjReference: "El cierre espiritual de la gira Bad: coro góspel, luces blancas y Michael de rodillas pidiendo un mundo mejor.",
          note: "Cuando miro al futuro solo quiero seguir creciendo a tu lado y ser cada día una mejor versión de mí para hacerte feliz. Te deseo un nuevo año de vida lleno de metas cumplidas, paz y muchísima luz, mi amor."
        },
        {
          id: "track-10",
          number: "10",
          actLabel: "ACTO II • DEDICATED TO YOU",
          title: "Human Nature",
          query: "Human Nature Michael Jackson",
          artistHint: "Michael Jackson",
          era: "thriller",
          eraLabel: "THRILLER (1982)",
          bgImage: "./images/mj/mj-10.jpg",
          theme: {
            accent: "#c084fc",
            overlay: "linear-gradient(135deg, rgba(88, 28, 135, 0.34), rgba(5, 5, 12, 0.75))",
            stageTag: "🌃 MIDNIGHT SKYLINE • ÚLTIMA PARADA"
          },
          easterEgg: {
            id: "robot",
            icon: "🎁",
            label: "Abrir Regalo #10",
            message: "🤖 *Bzzzt!* El famoso paso robótico de MJ en Human Nature en vivo."
          },
          mjReference: "Una de las baladas favoritas de MJ en vivo: atmósfera nocturna, sintetizadores suaves y el famoso robot freeze en el escenario.",
          note: "El cierre perfecto de nuestra noche bajo las estrellas, porque quererte se siente tan natural como respirar. Escúchala completa, mi vida, para descubrir la sorpresa final que preparé especialmente para tu 18 de diciembre.",
          unlocksEncore: true
        }
      ]
    }
  },

  gallery: [
    {
      id: "press-1",
      image: "./images/Juntos 1.jpeg",
      magazine: "ROLLING STONE",
      headline: "¡EXCLUSIVA! CAPTADOS EN PLENA GIRA",
      date: "JUNTOS • EDICIÓN VIP",
      anecdote: "Aunque te hagas la seria o la amargada, mi superpoder favorito en este mundo siempre será sacarte una sonrisa. Contigo cualquier día se siente como primera fila del mejor concierto de mi vida."
    },
    {
      id: "press-2",
      image: "./images/Sola 1.jpeg",
      magazine: "VOGUE & BILLBOARD",
      headline: "LA ESTRELLA PRINCIPAL DEL SHOW",
      date: "PORTADA OFICIAL",
      anecdote: "Por eso siempre te tomo fotos cuando estás descuidada: porque sin posar ni darte cuenta te ves absolutamente hermosa. No hace falta reflector cuando ya brillas con luz propia."
    },
    {
      id: "press-3",
      image: "./images/Juntos 2.jpeg",
      magazine: "BRAVO",
      headline: "LA DUPLA QUE ROMPIÓ TODOS LOS RÉCORDS",
      date: "BACKSTAGE PASS",
      anecdote: "Gracias por ser mi compañera de aventuras, de risas y de canciones a todo volumen."
    },
    {
      id: "press-4",
      image: "./images/Sola 2.jpeg",
      magazine: "MTV NEWS",
      headline: "BELLEZA Y ACTITUD DE LEYENDA",
      date: "TOUR DIARY",
      anecdote: "Cada vez que veo esta foto recuerdo lo afortunado que soy de compartir mi vida contigo."
    },
    {
      id: "press-5",
      image: "./images/Sola 3.jpeg",
      magazine: "VANITY FAIR",
      headline: "EL ENCANTO QUE DETIENE EL ESTADIO",
      date: "VIP LOUNGE",
      anecdote: "Aunque te tapes la cara, tu silueta y tu cuerpo tienen esa presencia increíble que detiene cualquier estadio. Literalmente eres arte de pies a cabeza."
    },
    {
      id: "press-6",
      image: "./images/Sola 4.jpeg",
      magazine: "TIME",
      headline: "ANDRI: REINA ABSOLUTA DE ESTE TOUR",
      date: "18 DE DICIEMBRE",
      anecdote: "¡Feliz cumpleaños, mi amor! Que este nuevo año supere cualquier récord y te regale toda la alegría que mereces."
    }
  ],

  // Canción romántica de fondo para Galería (Nivel 11) y Encore (Nivel 12)
  finaleTrack: {
    id: "finale-track",
    title: "You Are Not Alone",
    query: "You Are Not Alone Michael Jackson",
    artistHint: "Michael Jackson",
    era: "dangerous",
    eraLabel: "HISTORY (1995)",
    note: "Banda sonora de nuestros recuerdos y tu gran Encore."
  },

  encore: {
    badge: "FINAL ENCORE • 18 DE DICIEMBRE",
    title: "Querida Andri,",
    paragraphs: [
      "Hoy 18 de diciembre las luces del estadio se encienden únicamente para celebrar tu vida. Quise armar esta gira de Michael Jackson para ti porque, al igual que los espectáculos que hacen historia, tú llegaste a mi vida para transformarla en algo inolvidable.",
      "Gracias por tu ternura, tu sonrisa, tu forma tan única de querer y por cada momento que compartimos juntos. Deseo que este nuevo año de vida te traiga salud, sueños cumplidos y muchísimas razones para seguir bailando juntos."
    ],
    signature: "Con todo mi amor, tu fan #1 para siempre.",
    coupon: {
      title: "GOLDEN TICKET • REGALO SORPRESA",
      description: "Válido por una cita especial y celebración épica juntos este 18 de diciembre (sin fecha de caducidad).",
      code: "ANDRI-1812-LOVE"
    }
  }
};

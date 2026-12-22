/* Pestaña de metodología: ecuaciones (KaTeX), verificación, validación y referencias. */
(function (root) {
  "use strict";
  function ec(tex) { return "<div class='ecuacion' data-tex='" + tex.replace(/'/g, "&#39;") + "'></div>"; }
  function i(tex) { return "<span data-texi='" + tex.replace(/'/g, "&#39;") + "'></span>"; }
  function doi(d) { return "<a href='https://doi.org/" + d + "'>doi:" + d + "</a>"; }

  var HTML = [
    "<h2>Metodología</h2>",
    "<p class='aviso'>Esta herramienta es un modelo académico de primer orden. No es un pronóstico ni una alerta. En Ecuador, el pronóstico y el monitoreo oficiales de caída de ceniza son del Instituto Geofísico de la Escuela Politécnica Nacional (IG-EPN).</p>",
    "<p>La herramienta calcula la carga de tefra en el suelo (kg/m²) con el modelo de advección y difusión de Suzuki (1983), en la forma que usa el programa de código abierto Tephra2 (Bonadonna et al., 2005; Connor y Connor, 2006). La columna eruptiva se parte en niveles y el depósito se parte en clases de tamaño; cada par nivel–tamaño es una parcela de masa que cae, es llevada por el viento y se abre por la turbulencia del aire. Lo que cae en cada punto es la suma de todas las parcelas. El código se escribió desde las ecuaciones y se comparó con Tephra2 compilado desde su fuente (sección 8).</p>",

    "<h3>1. Carga en el suelo</h3>",
    "<p>Para la clase de tamaño " + i("i") + " liberada desde el nivel " + i("j") + ", con masa " + i("m_{ij}") + ", la carga en el punto " + i("(x, y)") + " (norte y este respecto del centro de emisión) es una gaussiana:</p>",
    ec("M(x,y) = \\sum_i \\sum_j \\frac{m_{ij}}{\\pi\\, S_{ij}} \\exp\\!\\left[-\\frac{(x-\\bar x_{ij})^2 + (y-\\bar y_{ij})^2}{S_{ij}}\\right], \\qquad S_{ij} = 2\\sigma_{ij}^2"),
    "<p>donde " + i("(\\bar x_{ij}, \\bar y_{ij})") + " es el punto al que el viento lleva la parcela mientras cae y " + i("\\sigma_{ij}^2") + " es la varianza de la gaussiana en cada eje. Cada gaussiana integra exactamente " + i("m_{ij}") + " sobre el plano, así que la masa se conserva.</p>",

    "<h3>2. Fuente: columna y tamaño de grano</h3>",
    "<p>La columna va de la cota del centro de emisión " + i("z_v") + " a la altura total " + i("H") + " (sobre el nivel del mar) y se parte en " + i("N") + " niveles de alto " + i("\\Delta z = (H - z_v)/N") + ". El nivel " + i("j = 1, \\dots, N") + " libera su masa en " + i("z_j = z_v + j\\,\\Delta z") + ", con un peso que sigue una distribución beta en la altura normalizada " + i("\\xi_j = j/N") + ":</p>",
    ec("p_j \\propto \\xi_j^{\\,\\alpha-1}\\,(1-\\xi_j)^{\\beta-1}"),
    "<p>Con " + i("\\alpha = \\beta = 1") + " todos los niveles liberan lo mismo; con " + i("\\alpha > \\beta") + " la masa se concentra en la parte alta de la columna, donde la pluma se extiende. Como Tephra2, en el nivel más alto (" + i("\\xi = 1") + ") se evalúa la beta en " + i("\\xi = 0.999") + ".</p>",
    "<p>El tamaño de grano total es normal en unidades " + i("\\phi = -\\log_2 d") + " (" + i("d") + " en mm), con mediana " + i("\\mu_\\phi") + " y desviación " + i("\\sigma_\\phi") + ", entre " + i("\\phi_{\\min}") + " (lo más grueso) y " + i("\\phi_{\\max}") + ". Se parte en " + i("N") + " clases de ancho " + i("\\Delta\\phi") + " y cada clase se representa por su borde grueso " + i("\\phi_i = \\phi_{\\min} + (i-1)\\Delta\\phi") + ":</p>",
    ec("f_i \\propto \\exp\\!\\left[-\\frac{(\\phi_i - \\mu_\\phi)^2}{2\\sigma_\\phi^2}\\right], \\qquad m_{ij} = M_0\\, \\frac{p_j\\, f_i}{\\sum_k p_k \\sum_k f_k}"),
    "<p>con " + i("M_0") + " la masa total. La densidad de la partícula pasa linealmente en " + i("\\phi") + " de la de la pómez (" + i("\\phi \\le -1") + ") a la lítica (" + i("\\phi \\ge 7") + "), como en Tephra2.</p>",

    "<h3>3. Velocidad de caída</h3>",
    "<p>La velocidad terminal depende del número de Reynolds de la partícula, con los tres regímenes de Kunii y Levenspiel (1969) que usaron Bonadonna et al. (1998):</p>",
    ec("v_\\ell = \\frac{\\rho_p\\, g\\, d^2}{18\\,\\mu} \\;(Re < 6), \\qquad v_i = d\\left(\\frac{4 g^2 \\rho_p^2}{225\\,\\mu\\,\\rho_a}\\right)^{1/3} \\;(6 \\le Re < 500), \\qquad v_t = \\sqrt{\\frac{3.1\\,\\rho_p\\, g\\, d}{\\rho_a}} \\;(Re \\ge 500)"),
    "<p>con " + i("Re = d\\,\\rho_a\\,v/\\mu") + ", " + i("g = 9.81") + " m/s², viscosidad del aire " + i("\\mu = 1.8325\\times10^{-5}") + " Pa·s y densidad del aire " + i("\\rho_a(z) = 1.293\\,e^{-z/8200}") + " kg/m³. Se prueba primero el régimen laminar; si da " + i("Re \\ge 6") + " se pasa al intermedio y, si este da " + i("Re \\ge 500") + ", al turbulento. El tiempo para bajar un nivel es " + i("\\Delta z / v") + ", con la densidad del aire evaluada en el borde superior del nivel. Desde el centro de emisión hasta el suelo, a la cota " + i("z_s") + ", se usa la densidad del aire a la cota del centro de emisión. El tiempo total de caída de la parcela es " + i("t_{ij}") + ".</p>",

    "<h3>4. Viento</h3>",
    "<p>El viento se da como un perfil de altura, rapidez y dirección <b>hacia donde sopla</b> (la convención de Tephra2), igual en todo el mapa y constante en el tiempo. Se interpola linealmente a la altura de cada nivel, la rapidez y la dirección por separado; por debajo del primer dato se usa el primero, y por encima del último, el último. Tephra2 hace lo mismo arriba, pero abajo interpola desde rapidez y dirección cero en el nivel del mar, lo que frena el viento y lo gira hacia el norte sin que los datos lo digan; para reproducirlo, agrega un nivel a 0 m con rapidez y dirección 0. Antes de interpolar, la herramienta ajusta las direcciones para que no salten más de 180° entre niveles (350° y 10° se interpolan pasando por 0°); Tephra2 interpola los grados tal cual vienen. Los resultados solo difieren de Tephra2 en esos dos casos. El desplazamiento de la parcela suma el viento de cada nivel que atraviesa:</p>",
    ec("\\bar x_{ij} = \\sum_{k \\le j} u_k\\, \\Delta t_{ik}\\cos\\theta_k, \\qquad \\bar y_{ij} = \\sum_{k \\le j} u_k\\, \\Delta t_{ik}\\sin\\theta_k"),
    "<p>Entre el centro de emisión y el suelo, Tephra2 usa la dirección del viento del nivel del centro de emisión y su rapidez multiplicada por " + i("z_s/z_v") + "; la herramienta hace lo mismo. Si la componente media del viento en un eje es exactamente cero, Tephra2 la cambia por 0.001 m/s, y aquí también, para que los resultados coincidan.</p>",
    "<p>Si traes el viento de un modelo meteorológico, la herramienta pide a Open-Meteo el modelo GFS de la NOAA en los 44 niveles de presión de 1000 a 10 hPa, con la altura geopotencial de cada nivel, y suma 180° a la dirección, porque la convención meteorológica es la dirección de donde viene el viento. La documentación de Open-Meteo no dice la convención; se supone la meteorológica estándar, que es la de GFS.</p>",

    "<h3>5. Difusión</h3>",
    "<p>Hay dos regímenes según el tiempo de caída. Las partículas que caen en menos que el umbral " + i("t_{FTT}") + " (gruesas) se abren con difusión lineal (ley de Fick) con coeficiente " + i("K") + "; las que tardan más (finas) siguen la ley de potencia de Suzuki (1983) con la difusividad turbulenta aparente " + i("C") + ", que vale 0.04 m²/s en Suzuki (1983) y Bonadonna et al. (2005):</p>",
    ec("S_{ij} = 2\\sigma_{ij}^2 = \\begin{cases} 4K\\,(t_{ij} + t'_j), & t'_j = 0.0032\\, h_j^2 / K, \\quad t_{ij} < t_{FTT} \\\\[4pt] \\tfrac{8C}{5}\\,(t_{ij} + t'_j)^{5/2}, & t'_j = (0.2\\, h_j^2)^{2/5}, \\quad t_{ij} \\ge t_{FTT} \\end{cases}"),
    "<p>donde " + i("h_j = z_j - z_v") + " es la altura del nivel sobre el centro de emisión y " + i("t'_j") + " es un tiempo adicional que representa el ancho de la pluma a esa altura (Bonadonna et al., 2005, ec. 7 y 9).</p>",
    "<p><b>Diferencia con lo impreso.</b> Bonadonna et al. (2005) escriben la gaussiana como " + i("\\frac{1}{2\\pi\\sigma^2}\\exp[-r^2/(2\\sigma^2)]") + " con " + i("\\sigma^2 = 4K(t+t')") + " (ec. 5 y 6) y " + i("\\sigma^2 = \\tfrac{8C}{5}(t+t')^{5/2}") + " (ec. 8). El código de Tephra2 usa " + i("\\frac{1}{\\pi S}\\exp(-r^2/S)") + " con esas mismas expresiones como " + i("S") + ", es decir, " + i("\\sigma^2 = 2K(t+t')") + " y " + i("\\sigma^2 = \\tfrac{4C}{5}(t+t')^{5/2}") + ". Esta segunda forma es la de la difusión de Fick (" + i("\\sigma^2 = 2Kt") + ") y la de Suzuki (1983). La herramienta sigue el código de Tephra2, porque los valores de " + i("K") + " y del umbral que publican los estudios hechos con Tephra2 se obtuvieron con él. El " + i("t'") + " de las partículas finas no depende de " + i("C") + " y no es dimensionalmente homogéneo; se deja tal como está en el artículo y en el código.</p>",

    "<h3>6. Cantidad emitida y espesor</h3>",
    "<p>La masa se da directamente, como volumen del depósito " + i("V") + " con su densidad " + i("\\rho_{dep}") + " (" + i("M_0 = V\\rho_{dep}") + "), o como duración de una fase sostenida con la relación empírica de Mastin et al. (2009, ec. 1):</p>",
    ec("H_{sc} = 2.00\\, \\dot V^{0.241} \\quad\\Rightarrow\\quad M_0 = \\rho_{DRE}\\, \\left(\\frac{H_{sc}}{2.00}\\right)^{1/0.241} T"),
    "<p>con " + i("H_{sc}") + " la altura de la columna sobre el cráter en km, " + i("\\dot V") + " el caudal en m³/s de roca densa, " + i("\\rho_{DRE} = 2500") + " kg/m³ y " + i("T") + " la duración. Mastin et al. (2009) indican que, para una altura dada, el caudal real puede ser unas cuatro veces mayor o menor (intervalo del 50 %). El espesor es la carga dividida por la densidad del depósito, " + i("e = M/\\rho_{dep}") + ": con 1000 kg/m³, 1 kg/m² es 1 mm.</p>",

    "<h3>7. Incertidumbre y ajuste a datos de campo</h3>",
    "<p><b>Monte Carlo.</b> Cada corrida toma al azar la altura de la columna, la masa, la mediana y la desviación del tamaño, " + i("K") + ", un factor de la rapidez del viento y un giro de todo el perfil, dentro de los rangos que eliges (distribuciones uniformes; la masa y " + i("K") + " uniformes en logaritmo) y recalcula. Para cada sitio se dan los percentiles 5, 50 y 95 y la fracción de corridas que superan el umbral. El generador aleatorio tiene semilla fija, así que el resultado se repite. El mapa de probabilidad usa 30 pasos por eje y una malla más gruesa para que tarde poco. Los rangos son tuyos: el resultado mide la sensibilidad a lo que no sabes, no una probabilidad de que la erupción ocurra.</p>",
    "<p><b>Ajuste.</b> Como en la versión de inversión de Tephra2 (Connor y Connor, 2006), se buscan los parámetros que mejor reproducen las cargas medidas, con el método simplex de Nelder y Mead (coeficientes estándar; Lagarias et al., 1998) en un espacio sin límites (cada parámetro pasa por una función logística entre su mínimo y su máximo) y tres arranques sucesivos. Se puede minimizar el chi cuadrado de Tephra2, " + i("\\sum (M_c - M_o)^2/M_o") + ", el error cuadrático medio, o el error en logaritmo, " + i("\\sum [\\log_{10}(M_c/M_o)]^2") + ", que da el mismo peso a los puntos cercanos y a los lejanos. La altura de la columna, " + i("K") + " y el tamaño de grano se compensan entre sí, así que el ajuste puede dar buenos números con parámetros poco realistas; la masa suele ser lo mejor determinado (Connor y Connor, 2006; Volentik et al., 2010). Un parámetro que termina en el límite de su rango no está determinado por los datos.</p>",

    "<h3>8. Verificación de la programación</h3>",
    "<p>En <code>tests/</code> hay 439 pruebas automáticas (<code>node tests/pruebas.js</code>):</p>",
    "<ul>",
    "<li><b>Comparación con Tephra2.</b> Se compiló el programa original (<a href='https://github.com/geoscience-community-codes/tephra2'>geoscience-community-codes/tephra2</a>, GPL-3, sin cambios en el cálculo, imprimiendo 15 cifras) y se corrió en 6 escenarios con 61 puntos cada uno: el ejemplo de Colima que trae Tephra2, una columna andina con viento que gira con la altura, sin viento, viento que cruza el norte, viento que empieza por encima del centro de emisión y todo en el régimen de ley de potencia; con distintas formas de columna, tamaños, densidades y cotas del terreno. En los 366 puntos la carga coincide con una diferencia relativa máxima de " + i("8\\times10^{-9}") + " y el porcentaje de cada clase de tamaño, con menos de " + i("10^{-5}") + " puntos porcentuales. Tephra2 no se incluye en el repositorio; <code>tests/generar_referencias.js</code> explica cómo regenerar los valores.</li>",
    "<li><b>Conservación de la masa.</b> La suma de las parcelas es la masa total y la integral de la malla da la masa total con 0.2 % de error, con y sin viento; la carga es proporcional a la masa; sin viento el depósito es simétrico (la asimetría que deja el 0.001 m/s de Tephra2 es menor que 1 %).</li>",
    "<li><b>Física.</b> Las tres fórmulas de velocidad terminal, el régimen que corresponde a partículas de 0.1 mm, 0.5 mm y 16 mm, que en aire menos denso la partícula cae más rápido, la densidad de la partícula según el tamaño, y la interpolación del viento.</li>",
    "<li><b>Resto.</b> Isolíneas de un campo gaussiano (círculos del radio correcto, cerrados), la relación de Mastin, el Monte Carlo (reproducible y que sin rangos da el valor determinista), el ajuste (recupera masa, " + i("K") + " y mediana de datos sintéticos; Nelder-Mead encuentra el mínimo de Rosenbrock), la conversión UTM comparada con PROJ en 7 puntos del Ecuador (diferencia menor que 1 cm) y la lectura del viento de Open-Meteo.</li>",
    "</ul>",

    "<h3>9. Comparación con erupciones ecuatorianas</h3>",
    "<p><code>tests/validacion.js</code> repite estas cuentas.</p>",
    "<p><b>Pululahua, hace 2450 años.</b> Se ajustó el modelo a los 71 espesores de la capa pliniana medidos por Volentik et al. (2010), en la tabla que publicaron Constantinescu et al. (2021) con su código (el título de la hoja menciona las capas BF2, BF3 y WA; Constantinescu et al. la usan para la fase climática BF2). Los datos no se incluyen porque ese repositorio no declara licencia. Con depósito de 1000 kg/m³, viento débil del noreste (2 m/s hacia el suroeste) y terreno a 2500 m:</p>",
    "<table class='tabla'><thead><tr><th>Qué se dejó libre</th><th class='num'>Masa (kg)</th><th class='num'>Error típico</th><th class='num'>R²</th></tr></thead><tbody>",
    "<tr><td>Masa, altura, K, mediana y σ (chi cuadrado)</td><td class='num'>1.9 × 10¹¹</td><td class='num'>× 1.30</td><td class='num'>0.91</td></tr>",
    "<tr><td>Lo mismo (error en logaritmo)</td><td class='num'>2.1 × 10¹¹</td><td class='num'>× 1.30</td><td class='num'>0.90</td></tr>",
    "<tr><td>Altura fija en 25 km (chi cuadrado)</td><td class='num'>1.8 × 10¹¹</td><td class='num'>× 1.30</td><td class='num'>0.91</td></tr>",
    "<tr><td>Altura fija en 15, 20 y 30 km (logaritmo)</td><td class='num'>1.9 a 2.6 × 10¹¹</td><td class='num'>× 1.30 a 1.35</td><td class='num'>0.76 a 0.91</td></tr>",
    "<tr><td>Altura fija en 35 km (logaritmo)</td><td class='num'>9.3 × 10¹¹</td><td class='num'>× 1.49</td><td class='num'>0.76</td></tr>",
    "</tbody></table>",
    "<p>Los ajustes buenos dan entre 1.8 y 2.6 × 10¹¹ kg, dentro del rango de 1.5 a 5 × 10¹¹ kg de Constantinescu et al. (2021) y por debajo de los 4.5 ± 1.5 × 10¹¹ kg de Volentik et al. (2010), que integraron además el depósito lejano, del que estos 71 puntos (todos a menos de 17 km) no dicen nada. La altura de la columna no queda determinada, y " + i("K") + " termina siempre en el límite superior del ajuste (10⁵ m²/s): cerca del cráter el depósito es más ancho que lo que produce una columna vertical. Es lo que se espera si la tefra se dispersó desde una nube paraguas, que es la conclusión de Constantinescu et al. (2021), y es un límite de este modelo. El ejemplo de Pululahua usa el ajuste con la altura fija en 25 km.</p>",
    "<p><b>Reventador, 3 de noviembre de 2002.</b> Hall et al. (2004) describen una columna de 16 a 17 km, unos 300 millones de m³ de ceniza, viento por debajo de 16 km hacia el oeste-suroeste y el suroeste, hacia Quito, a 30–45 km/h, viento hacia el este por encima, y entre 1 y 5 mm de ceniza en Quito, a unos 95 km. Con 17 km sobre el nivel del mar, viento de 10 m/s hacia 247.5° bajo 16 km y hacia el este encima, y 0.3 km³ a 1000 kg/m³, el modelo da en Quito entre 3.5 y 7.3 mm según el tamaño de grano supuesto (mediana de 1 a 3 φ), del orden de lo observado. " + i("K") + " no influye a esa distancia. Si en cambio la masa se calcula con Mastin et al. (2009) para la fase paroxismal de unos 45 minutos, sale 1.8 × 10¹⁰ kg y el modelo da 0.2 a 0.5 mm en Quito: esa fase sola no explica la ceniza de Quito, lo que concuerda con que el volumen publicado incluye toda la emisión del día. Es una prueba de órdenes de magnitud, no un ajuste: el tamaño de grano, la densidad del depósito y el detalle del viento son supuestos.</p>",
    "<p><b>Tungurahua, 16 y 17 de agosto de 2006.</b> El ejemplo usa la columna de 16 a 18 km sobre el cráter y los 42 a 57 millones de m³ de Eychenne et al. (2012) y viento hacia el oeste. No se comparó con espesores medidos, porque no se tuvo acceso a ellos con una licencia que permita usarlos. Además, ese depósito es bimodal porque tiene ceniza fina de los flujos piroclásticos (Eychenne et al., 2012), cosa que este modelo no representa.</p>",

    "<h3>10. Límites</h3>",
    "<ul>",
    "<li>Viento igual en todo el mapa y constante durante la erupción. Las erupciones largas, como las de Tungurahua o Sangay, depositan con vientos que cambian; para ellas conviene correr varias fases.</li>",
    "<li>Columna vertical. No representa una pluma doblada por el viento (penachos débiles) ni una nube paraguas (erupciones grandes), ni la ceniza que sube de los flujos piroclásticos.</li>",
    "<li>Cada partícula cae sola. No hay agregación ni lavado por lluvia, que hacen caer la ceniza fina antes; el modelo tiende a llevar la ceniza fina más lejos de lo real.</li>",
    "<li>El terreno se toma plano a una cota fija para el mapa (cada sitio puede tener su cota). Fuera de unos 300 km la proyección local y el viento uniforme pierden validez; la malla se recorta a 750 km.</li>",
    "<li>El espesor depende de la densidad del depósito que supongas; la ceniza mojada o compactada tiene otra densidad.</li>",
    "</ul>",

    "<h3>11. Datos y licencias</h3>",
    "<ul>",
    "<li>Volcanes: Global Volcanism Program (2013), Volcanoes of the World 4.9.0 (lista de volcanes del Holoceno descargada en 2020), Smithsonian Institution.</li>",
    "<li>Poblados: Natural Earth, Populated Places 1:10m, de dominio público.</li>",
    "<li>Viento y cotas: Open-Meteo (CC BY 4.0), con el modelo GFS de la NOAA y el modelo de elevación Copernicus GLO-90.</li>",
    "<li>Búsqueda de lugares: Nominatim, con datos de OpenStreetMap (ODbL).</li>",
    "<li>Mapas base de OpenTopoMap, OpenStreetMap y Esri, con sus atribuciones en el mapa. Leaflet (BSD-2) y KaTeX (MIT) van incluidos.</li>",
    "</ul>",

    "<h3>Referencias</h3>",
    "<ul class='referencias'>",
    "<li>Bonadonna, C., Connor, C. B., Houghton, B. F., Connor, L., Byrne, M., Laing, A. y Hincks, T. K. (2005). Probabilistic modeling of tephra dispersal: Hazard assessment of a multiphase rhyolitic eruption at Tarawera, New Zealand. <i>Journal of Geophysical Research</i>, 110, B03203. " + doi("10.1029/2003JB002896") + "</li>",
    "<li>Bonadonna, C., Ernst, G. G. J. y Sparks, R. S. J. (1998). Thickness variations and volume estimates of tephra fall deposits: the importance of particle Reynolds number. <i>Journal of Volcanology and Geothermal Research</i>, 81(3–4), 173–187. " + doi("10.1016/S0377-0273(98)00007-9") + "</li>",
    "<li>Connor, L. J. y Connor, C. B. (2006). Inversion is the key to dispersion: understanding eruption dynamics by inverting tephra fallout. En Mader, H. M., Coles, S. G., Connor, C. B. y Connor, L. J. (eds.), <i>Statistics in Volcanology</i>, IAVCEI Special Publications 1, 231–242. Geological Society, Londres. " + doi("10.1144/IAVCEI001.18") + "</li>",
    "<li>Constantinescu, R., Hopulele-Gligor, A., Connor, C. B., Bonadonna, C., Connor, L. J., Lindsay, J. M., Charbonnier, S., et al. y Volentik, A. C. M. (2021). The radius of the umbrella cloud helps characterize large explosive volcanic eruptions. <i>Communications Earth &amp; Environment</i>, 2, 3. " + doi("10.1038/s43247-020-00078-3") + "</li>",
    "<li>Eychenne, J., Le Pennec, J.-L., Troncoso, L., Gouhier, M. y Nedelec, J.-M. (2012). Causes and consequences of bimodal grain-size distribution of tephra fall deposited during the August 2006 Tungurahua eruption (Ecuador). <i>Bulletin of Volcanology</i>, 74(1), 187–205. " + doi("10.1007/s00445-011-0517-5") + "</li>",
    "<li>Global Volcanism Program (2013). Volcanoes of the World, v. 4.x. Venzke, E. (ed.). Smithsonian Institution. " + doi("10.5479/si.GVP.VOTW4-2013") + "</li>",
    "<li>Hall, M., Ramón, P., Mothes, P., LePennec, J. L., García, A., Samaniego, P. y Yepes, H. (2004). Volcanic eruptions with little warning: the case of Volcán Reventador's Surprise November 3, 2002 Eruption, Ecuador. <i>Revista Geológica de Chile</i>, 31(2), 349–358. <a href='https://andeangeology.cl/index.php/revista1/article/view/V31n2-a10'>andeangeology.cl</a></li>",
    "<li>Kunii, D. y Levenspiel, O. (1969). <i>Fluidization Engineering</i>. Wiley, Nueva York.</li>",
    "<li>Lagarias, J. C., Reeds, J. A., Wright, M. H. y Wright, P. E. (1998). Convergence properties of the Nelder–Mead simplex method in low dimensions. <i>SIAM Journal on Optimization</i>, 9(1), 112–147. " + doi("10.1137/S1052623496303470") + "</li>",
    "<li>Mastin, L. G., Guffanti, M., Servranckx, R., Webley, P., Barsotti, S., Dean, K., Durant, A., Ewert, J. W., Neri, A., Rose, W. I., Schneider, D., Siebert, L., Stunder, B., Swanson, G., Tupper, A., Volentik, A. y Waythomas, C. F. (2009). A multidisciplinary effort to assign realistic source parameters to models of volcanic ash-cloud transport and dispersion during eruptions. <i>Journal of Volcanology and Geothermal Research</i>, 186(1–2), 10–21. " + doi("10.1016/j.jvolgeores.2009.01.008") + "</li>",
    "<li>Snyder, J. P. (1987). <i>Map Projections: A Working Manual</i>. U.S. Geological Survey Professional Paper 1395. " + doi("10.3133/pp1395") + "</li>",
    "<li>Suzuki, T. (1983). A theoretical model for dispersion of tephra. En Shimozuru, D. y Yokoyama, I. (eds.), <i>Arc Volcanism: Physics and Tectonics</i>, 95–113. Terra Scientific Publishing (TERRAPUB), Tokio.</li>",
    "<li>Volentik, A. C. M., Bonadonna, C., Connor, C. B., Connor, L. J. y Rosi, M. (2010). Modeling tephra dispersal in absence of wind: Insights from the climactic phase of the 2450 BP Plinian eruption of Pululagua volcano (Ecuador). <i>Journal of Volcanology and Geothermal Research</i>, 193(1–2), 117–136. " + doi("10.1016/j.jvolgeores.2010.03.011") + "</li>",
    "<li>Wilson, T. M., Jenkins, S. F. y Stewart, C. (2015). Volcanic ash fall impacts. En Loughlin, S. C., Sparks, R. S. J., Brown, S. K., Jenkins, S. F. y Vye-Brown, C. (eds.), <i>Global Volcanic Hazards and Risk</i>, 281–288. Cambridge University Press. " + doi("10.1017/CBO9781316276273.014") + "</li>",
    "</ul>"
  ].join("\n");

  function render(cont) {
    cont.innerHTML = HTML;
    if (!root.katex) return;
    cont.querySelectorAll("[data-tex]").forEach(function (e) { root.katex.render(e.getAttribute("data-tex"), e, { displayMode: true, throwOnError: false }); });
    cont.querySelectorAll("[data-texi]").forEach(function (e) { root.katex.render(e.getAttribute("data-texi"), e, { displayMode: false, throwOnError: false }); });
  }
  root.METODO = { render: render, HTML: HTML };
})(this);

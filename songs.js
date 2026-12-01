// Catálogo de canciones del juego.
// Formato de cada línea:  Título|Artista|Año|género|idioma
// - Año: año del lanzamiento original (disco o single).
// - género: una de las claves de GENRES; si valen dos, sepáralos con "/" (pop/balada).
//   El primero es el principal; en "Adivina el género" se acepta cualquiera.
// - idioma: es | en
// Para añadir canciones basta con añadir líneas. En "Artista" pon primero el artista
// principal; el resto (ft., &) solo se usa para mostrarlo.

export const GENRES = {
  pop: 'Pop',
  rock: 'Rock',
  indie: 'Indie / Alternativo',
  metal: 'Heavy / Metal',
  urbano: 'Reguetón / Urbano',
  rap: 'Rap / Hip hop',
  rnb: 'R&B / Soul',
  electronica: 'Electrónica / Dance',
  disco: 'Funk / Disco',
  flamenco: 'Flamenco / Rumba',
  tropical: 'Salsa / Bachata / Merengue',
  balada: 'Balada / Cantautor',
};

// Géneros que se parecen demasiado: nunca salen como opción falsa
// cuando la respuesta correcta es la clave.
export const CONFUSABLE = {
  pop: ['balada', 'rnb', 'electronica', 'indie', 'rock', 'disco', 'flamenco', 'urbano'],
  rock: ['pop', 'indie', 'metal', 'balada'],
  indie: ['rock', 'pop', 'electronica'],
  metal: ['rock'],
  urbano: ['rap', 'rnb', 'pop', 'tropical'],
  rap: ['urbano', 'rnb'],
  rnb: ['rap', 'urbano', 'pop', 'disco', 'balada'],
  electronica: ['pop', 'disco', 'indie'],
  disco: ['electronica', 'rnb', 'pop'],
  flamenco: ['pop', 'tropical'],
  tropical: ['urbano', 'flamenco'],
  balada: ['pop', 'rock', 'rnb'],
};

const RAW = `
Bohemian Rhapsody|Queen|1975|rock|en
Don't Stop Me Now|Queen|1978|rock|en
We Will Rock You|Queen|1977|rock|en
Another One Bites the Dust|Queen|1980|rock|en
Somebody to Love|Queen|1976|rock|en
Under Pressure|Queen & David Bowie|1981|rock|en
Heroes|David Bowie|1977|rock|en
Billie Jean|Michael Jackson|1982|pop|en
Thriller|Michael Jackson|1982|pop|en
Beat It|Michael Jackson|1982|pop|en
Smooth Criminal|Michael Jackson|1987|pop|en
Smells Like Teen Spirit|Nirvana|1991|rock|en
Hotel California|Eagles|1976|rock|en
Sweet Child O' Mine|Guns N' Roses|1987|rock|en
Livin' on a Prayer|Bon Jovi|1986|rock|en
Wonderwall|Oasis|1995|rock/indie|en
Mr. Brightside|The Killers|2004|indie/rock|en
Seven Nation Army|The White Stripes|2003|rock|en
Take On Me|a-ha|1985|pop/electronica|en
Africa|Toto|1982|rock/pop|en
Like a Prayer|Madonna|1989|pop|en
...Baby One More Time|Britney Spears|1998|pop|en
Toxic|Britney Spears|2003|pop|en
Crazy in Love|Beyoncé ft. Jay-Z|2003|rnb/pop|en
Single Ladies (Put a Ring on It)|Beyoncé|2008|rnb/pop|en
Umbrella|Rihanna ft. Jay-Z|2007|pop/rnb|en
Diamonds|Rihanna|2012|pop|en
We Found Love|Rihanna ft. Calvin Harris|2011|electronica/pop|en
Rolling in the Deep|Adele|2010|pop/rnb|en
Someone Like You|Adele|2011|balada/pop|en
Hello|Adele|2015|balada/pop|en
Shape of You|Ed Sheeran|2017|pop|en
Thinking Out Loud|Ed Sheeran|2014|balada/pop|en
Perfect|Ed Sheeran|2017|balada/pop|en
Uptown Funk|Mark Ronson ft. Bruno Mars|2014|disco/pop|en
Get Lucky|Daft Punk ft. Pharrell Williams|2013|disco/electronica|en
One More Time|Daft Punk|2000|electronica|en
Happy|Pharrell Williams|2013|pop/rnb|en
Blinding Lights|The Weeknd|2019|pop/electronica|en
Bad Guy|Billie Eilish|2019|pop|en
Levitating|Dua Lipa|2020|pop/disco|en
Lose Yourself|Eminem|2002|rap|en
Without Me|Eminem|2002|rap|en
Stan|Eminem ft. Dido|2000|rap|en
In Da Club|50 Cent|2003|rap|en
Gangsta's Paradise|Coolio ft. L.V.|1995|rap|en
Still D.R.E.|Dr. Dre ft. Snoop Dogg|1999|rap|en
Empire State of Mind|Jay-Z ft. Alicia Keys|2009|rap|en
HUMBLE.|Kendrick Lamar|2017|rap|en
SICKO MODE|Travis Scott|2018|rap|en
God's Plan|Drake|2018|rap|en
Hotline Bling|Drake|2015|rap/rnb|en
Stayin' Alive|Bee Gees|1977|disco|en
I Will Survive|Gloria Gaynor|1978|disco|en
September|Earth, Wind & Fire|1978|disco|en
Superstition|Stevie Wonder|1972|disco/rnb|en
Dancing Queen|ABBA|1976|pop/disco|en
Mamma Mia|ABBA|1975|pop|en
Gimme! Gimme! Gimme! (A Man After Midnight)|ABBA|1979|pop/disco|en
Every Breath You Take|The Police|1983|rock|en
Sweet Dreams (Are Made of This)|Eurythmics|1983|pop/electronica|en
Girls Just Want to Have Fun|Cyndi Lauper|1983|pop|en
Karma Chameleon|Culture Club|1983|pop|en
Back in Black|AC/DC|1980|rock|en
Highway to Hell|AC/DC|1979|rock|en
Enter Sandman|Metallica|1991|metal|en
Paranoid|Black Sabbath|1970|metal|en
The Final Countdown|Europe|1986|rock|en
Eye of the Tiger|Survivor|1982|rock|en
Imagine|John Lennon|1971|balada|en
Hey Jude|The Beatles|1968|rock|en
Come Together|The Beatles|1969|rock|en
(I Can't Get No) Satisfaction|The Rolling Stones|1965|rock|en
Stairway to Heaven|Led Zeppelin|1971|rock|en
Dancing in the Dark|Bruce Springsteen|1984|rock|en
Summer of '69|Bryan Adams|1984|rock|en
Don't You (Forget About Me)|Simple Minds|1985|rock|en
Personal Jesus|Depeche Mode|1989|electronica/rock|en
I Wanna Dance with Somebody (Who Loves Me)|Whitney Houston|1987|pop|en
I Will Always Love You|Whitney Houston|1992|balada|en
My Heart Will Go On|Celine Dion|1997|balada|en
Total Eclipse of the Heart|Bonnie Tyler|1983|balada/rock|en
Careless Whisper|George Michael|1984|balada/pop|en
Wake Me Up Before You Go-Go|Wham!|1984|pop|en
Last Christmas|Wham!|1984|pop|en
All I Want for Christmas Is You|Mariah Carey|1994|pop|en
Wannabe|Spice Girls|1996|pop|en
Everybody (Backstreet's Back)|Backstreet Boys|1997|pop|en
Torn|Natalie Imbruglia|1997|pop|en
Zombie|The Cranberries|1994|rock|en
Losing My Religion|R.E.M.|1991|indie/rock|en
Creep|Radiohead|1992|indie/rock|en
Song 2|Blur|1997|indie/rock|en
Basket Case|Green Day|1994|rock|en
Boulevard of Broken Dreams|Green Day|2004|rock|en
In the End|Linkin Park|2000|rock/metal|en
Numb|Linkin Park|2003|rock/metal|en
Viva La Vida|Coldplay|2008|rock/pop|en
Yellow|Coldplay|2000|rock/pop|en
Radioactive|Imagine Dragons|2012|rock|en
Believer|Imagine Dragons|2017|rock|en
Can't Stop|Red Hot Chili Peppers|2002|rock|en
Californication|Red Hot Chili Peppers|1999|rock|en
Sex on Fire|Kings of Leon|2008|rock|en
Do I Wanna Know?|Arctic Monkeys|2013|indie/rock|en
Pumped Up Kicks|Foster the People|2010|indie|en
Somebody That I Used to Know|Gotye ft. Kimbra|2011|indie|en
Kids|MGMT|2007|indie|en
Take Me Out|Franz Ferdinand|2004|indie/rock|en
Bad Romance|Lady Gaga|2009|pop/electronica|en
Poker Face|Lady Gaga|2008|pop/electronica|en
Shallow|Lady Gaga & Bradley Cooper|2018|balada/pop|en
No Scrubs|TLC|1999|rnb|en
Say My Name|Destiny's Child|1999|rnb|en
Yeah!|Usher ft. Lil Jon & Ludacris|2004|rnb|en
Rehab|Amy Winehouse|2006|rnb|en
Valerie|Mark Ronson ft. Amy Winehouse|2007|rnb|en
Respect|Aretha Franklin|1967|rnb|en
Ain't No Mountain High Enough|Marvin Gaye & Tammi Terrell|1967|rnb|en
Hit the Road Jack|Ray Charles|1961|rnb|en
Johnny B. Goode|Chuck Berry|1958|rock|en
Jailhouse Rock|Elvis Presley|1957|rock|en
Can't Help Falling in Love|Elvis Presley|1961|balada|en
Hips Don't Lie|Shakira ft. Wyclef Jean|2006|pop/urbano|en
Waka Waka (This Time for Africa)|Shakira|2010|pop|en
Livin' la Vida Loca|Ricky Martin|1999|pop/rock|en
Black Is Black|Los Bravos|1966|rock|en
Party Rock Anthem|LMFAO|2011|electronica|en
Titanium|David Guetta ft. Sia|2011|electronica|en
Wake Me Up|Avicii|2013|electronica|en
Don't You Worry Child|Swedish House Mafia|2012|electronica|en
Rhythm Is a Dancer|SNAP!|1992|electronica|en
What Is Love|Haddaway|1993|electronica|en
Blue (Da Ba Dee)|Eiffel 65|1998|electronica|en
Lean On|Major Lazer & DJ Snake ft. MØ|2015|electronica|en
Faded|Alan Walker|2015|electronica|en
Closer|The Chainsmokers ft. Halsey|2016|electronica|en
This Is What You Came For|Calvin Harris ft. Rihanna|2016|electronica|en
Call Me Maybe|Carly Rae Jepsen|2011|pop|en
Firework|Katy Perry|2010|pop|en
Roar|Katy Perry|2013|pop|en
Shake It Off|Taylor Swift|2014|pop|en
Love Story|Taylor Swift|2008|pop|en
Anti-Hero|Taylor Swift|2022|pop|en
Flowers|Miley Cyrus|2023|pop|en
As It Was|Harry Styles|2022|pop|en
drivers license|Olivia Rodrigo|2021|pop|en
STAY|The Kid LAROI & Justin Bieber|2021|pop|en
Sorry|Justin Bieber|2015|pop|en
Counting Stars|OneRepublic|2013|pop|en
All of Me|John Legend|2013|balada/pop|en
Stay With Me|Sam Smith|2014|balada/pop/rnb|en
Royals|Lorde|2013|pop|en
Chandelier|Sia|2014|pop|en
Cheap Thrills|Sia|2016|pop|en
Despacito|Luis Fonsi ft. Daddy Yankee|2017|urbano/pop|es
Gasolina|Daddy Yankee|2004|urbano|es
Con Calma|Daddy Yankee ft. Snow|2019|urbano|es
Dura|Daddy Yankee|2018|urbano|es
Limbo|Daddy Yankee|2012|urbano|es
Llamado de Emergencia|Daddy Yankee|2008|urbano|es
Rakata|Wisin & Yandel|2005|urbano|es
Danza Kuduro|Don Omar ft. Lucenzo|2010|urbano|es
Taki Taki|DJ Snake ft. Selena Gomez, Ozuna & Cardi B|2018|urbano|es
Mi Gente|J Balvin & Willy William|2017|urbano|es
Tusa|KAROL G & Nicki Minaj|2019|urbano|es
Bichota|KAROL G|2020|urbano|es
Provenza|KAROL G|2022|urbano|es
DÁKITI|Bad Bunny & Jhayco|2020|urbano|es
Tití Me Preguntó|Bad Bunny|2022|urbano|es
Callaita|Bad Bunny|2019|urbano|es
HAWÁI|Maluma|2020|urbano|es
Felices los 4|Maluma|2017|urbano|es
Chantaje|Shakira ft. Maluma|2016|urbano/pop|es
Mayores|Becky G ft. Bad Bunny|2017|urbano|es
Sin Pijama|Becky G & Natti Natasha|2018|urbano|es
Criminal|Natti Natasha & Ozuna|2017|urbano|es
Con Altura|ROSALÍA & J Balvin ft. El Guincho|2019|urbano|es
DESPECHÁ|ROSALÍA|2022|urbano|es
Malamente|ROSALÍA|2018|flamenco/pop/urbano|es
Quevedo: Bzrp Music Sessions, Vol. 52|Bizarrap & Quevedo|2022|urbano|es
Columbia|Quevedo|2023|urbano|es
Tú Me Dejaste De Querer|C. Tangana ft. La Húngara & Niño de Elche|2020|flamenco/pop|es
La Bicicleta|Carlos Vives & Shakira|2016|tropical/pop|es
Robarte un Beso|Carlos Vives & Sebastián Yatra|2017|tropical|es
Tacones Rojos|Sebastián Yatra|2021|pop|es
Ojos Así|Shakira|1998|pop|es
Estoy Aquí|Shakira|1995|pop|es
La Tortura|Shakira ft. Alejandro Sanz|2005|pop|es
Me Enamoré|Shakira|2017|pop/tropical|es
Corazón Partío|Alejandro Sanz|1997|pop/flamenco|es
Amiga Mía|Alejandro Sanz|1997|balada|es
Bulería|David Bisbal|2004|pop/flamenco|es
Ave María|David Bisbal|2002|pop|es
Lloraré las Penas|David Bisbal|2002|pop|es
Torero|Chayanne|2002|pop/tropical|es
María|Ricky Martin|1995|pop/tropical|es
La Copa de la Vida|Ricky Martin|1998|pop|es
Échame la Culpa|Luis Fonsi & Demi Lovato|2017|pop|es
Mi Gran Noche|Raphael|1967|pop|es
Un Rayo de Sol|Los Diablos|1970|pop|es
Soy Rebelde|Jeanette|1971|pop|es
Porque Te Vas|Jeanette|1974|pop|es
Libre|Nino Bravo|1972|balada|es
Un Beso y una Flor|Nino Bravo|1972|balada|es
Eres Tú|Mocedades|1973|balada|es
Gavilán o Paloma|Pablo Abraira|1977|balada|es
Vivir Así Es Morir de Amor|Camilo Sesto|1978|balada|es
Soy un Truhán, Soy un Señor|Julio Iglesias|1978|balada|es
Me Olvidé de Vivir|Julio Iglesias|1978|balada|es
Como una Ola|Rocío Jurado|1981|balada|es
Bailar Pegados|Sergio Dalma|1991|balada|es
Mediterráneo|Joan Manuel Serrat|1971|balada|es
Y Nos Dieron las Diez|Joaquín Sabina|1992|balada|es
19 Días y 500 Noches|Joaquín Sabina|1999|balada|es
Contigo|Joaquín Sabina|1996|balada|es
La Flaca|Jarabe de Palo|1996|rock/pop|es
Depende|Jarabe de Palo|1998|rock/pop|es
Rosas|La Oreja de Van Gogh|2003|pop|es
Puedes Contar Conmigo|La Oreja de Van Gogh|2003|pop/rock|es
La Playa|La Oreja de Van Gogh|2000|pop|es
Sobreviviré|Mónica Naranjo|2000|pop/balada|es
Insurrección|El Último de la Fila|1988|rock|es
La Chica de Ayer|Nacha Pop|1980|pop|es
Cadillac Solitario|Loquillo y Los Trogloditas|1983|rock|es
Escuela de Calor|Radio Futura|1984|rock|es
Enamorado de la Moda Juvenil|Radio Futura|1980|pop|es
Ni Tú Ni Nadie|Alaska y Dinarama|1984|pop|es
A Quién Le Importa|Alaska y Dinarama|1986|pop|es
Bailando|Alaska y los Pegamoides|1982|pop|es
Me Colé en una Fiesta|Mecano|1982|pop|es
Hijo de la Luna|Mecano|1986|pop/balada|es
Cruz de Navajas|Mecano|1986|pop|es
Mujer Contra Mujer|Mecano|1988|pop/balada|es
La Fuerza del Destino|Mecano|1988|pop|es
Resistiré|Dúo Dinámico|1988|pop|es
La Puerta de Alcalá|Ana Belén & Víctor Manuel|1986|pop|es
Maldito Duende|Héroes del Silencio|1990|rock|es
Entre Dos Tierras|Héroes del Silencio|1990|rock|es
Sin Documentos|Los Rodríguez|1993|rock|es
Fiesta Pagana|Mägo de Oz|2000|metal|es
Antes de Que Cuente Diez|Fito y Fitipaldis|2009|rock|es
Soldadito Marinero|Fito y Fitipaldis|2003|rock|es
Por la Boca Vive el Pez|Fito y Fitipaldis|2006|rock|es
Princesas|Pereza|2005|rock/pop|es
Zapatillas|El Canto del Loco|2005|rock/pop|es
La Raja de Tu Falda|Estopa|1999|flamenco|es
Como Camarón|Estopa|1999|flamenco|es
Me Quedo Contigo|Los Chunguitos|1980|flamenco|es
Volando Voy|Camarón de la Isla|1979|flamenco|es
Bamboleo|Gipsy Kings|1987|flamenco|es
Ella|Bebe|2004|pop/flamenco|es
Malo|Bebe|2004|pop/flamenco|es
Aserejé|Las Ketchup|2002|pop|es
Lo Malo|Aitana & Ana Guerra|2018|pop|es
SloMo|Chanel|2022|pop|es
Ay Mamá|Rigoberta Bandini|2022|pop|es
Rayando el Sol|Maná|1990|rock|es
Oye Mi Amor|Maná|1992|rock|es
Vivir Sin Aire|Maná|1992|rock/balada|es
Clavado en un Bar|Maná|1997|rock|es
Mariposa Traicionera|Maná|2002|rock|es
Labios Compartidos|Maná|2006|rock/balada|es
Corazón Espinado|Santana ft. Maná|1999|rock/pop|es
De Música Ligera|Soda Stereo|1990|rock|es
Persiana Americana|Soda Stereo|1986|rock|es
Lamento Boliviano|Enanitos Verdes|1994|rock|es
La Bamba|Los Lobos|1987|rock|es
La Camisa Negra|Juanes|2004|rock/pop|es
A Dios le Pido|Juanes|2002|rock/pop|es
Me Enamora|Juanes|2007|rock/pop|es
Vivir Mi Vida|Marc Anthony|2013|tropical|es
Valió la Pena|Marc Anthony|2004|tropical|es
La Vida Es un Carnaval|Celia Cruz|1998|tropical|es
Obsesión|Aventura|2002|tropical|es
Propuesta Indecente|Romeo Santos|2013|tropical|es
La Gozadera|Gente de Zona ft. Marc Anthony|2015|tropical|es
Suavemente|Elvis Crespo|1998|tropical|es
Burbujas de Amor|Juan Luis Guerra|1990|tropical|es
La Bilirrubina|Juan Luis Guerra|1990|tropical|es
Ojalá Que Llueva Café|Juan Luis Guerra|1989|tropical|es
La Torre Picasso|Arde Bogotá|2024|rock|es
La Salvación|Arde Bogotá|2023|rock|es
Cowboys de la A3|Arde Bogotá|2023|rock|es
Caminando por la Vida|Melendi|2005|flamenco/pop|es
Con la Luna Llena|Melendi|2003|flamenco/pop|es
Tocado y Hundido|Melendi|2014|pop/balada|es
Lágrimas Desordenadas|Melendi|2012|pop|es
Destino o Casualidad|Melendi ft. Ha*Ash|2017|balada/pop|es
Desde Que Estamos Juntos|Melendi|2016|pop|es
Solamente Tú|Pablo Alborán|2011|balada|es
Saturno|Pablo Alborán|2017|balada/pop|es
Te He Echado de Menos|Pablo Alborán|2014|balada/pop|es
Y, ¿Si Fuera Ella?|Alejandro Sanz|1997|balada/pop|es
Sin Ti No Soy Nada|Amaral|2002|pop/rock|es
El Universo Sobre Mí|Amaral|2005|rock/pop|es
Como Hablar|Amaral|2002|pop/rock|es
20 de Enero|La Oreja de Van Gogh|2003|pop|es
Muñeca de Trapo|La Oreja de Van Gogh|2006|pop|es
Cuéntame al Oído|La Oreja de Van Gogh|1998|pop|es
El 28|La Oreja de Van Gogh|1998|pop|es
Dulce Locura|La Oreja de Van Gogh|2006|pop|es
Devuélveme a Mi Chica|Hombres G|1985|pop/rock|es
Venecia|Hombres G|1985|pop/rock|es
Marta Tiene un Marcapasos|Hombres G|1986|pop/rock|es
Hoy No Me Puedo Levantar|Mecano|1981|pop|es
Una Rosa Es una Rosa|Mecano|1991|pop|es
Déjame|Los Secretos|1981|pop/rock|es
En Algún Lugar|Duncan Dhu|1986|pop/rock|es
Camino Soria|Gabinete Caligari|1987|rock|es
La Chispa Adecuada|Héroes del Silencio|1993|rock|es
So Payaso|Extremoduro|1996|rock|es
Salir|Extremoduro|2002|rock|es
Me Equivocaría Otra Vez|Fito y Fitipaldis|2006|rock|es
Copenhague|Vetusta Morla|2008|indie|es
La Tormenta de Arena|Dorian|2009|indie/electronica|es
La Revolución Sexual|La Casa Azul|2007|pop/electronica|es
20 de Abril|Celtas Cortos|1991|rock|es
Lo Echamos a Suertes|Ella Baila Sola|1996|pop|es
Embrujada|Tino Casal|1983|pop/electronica|es
Amante Bandido|Miguel Bosé|1984|pop|es
Si Tú No Vuelves|Miguel Bosé|1993|pop/balada|es
El Talismán|Rosana|1996|pop|es
Me Gustas Tú|Manu Chao|2001|pop|es
Clandestino|Manu Chao|1998|pop|es
Desesperada|Marta Sánchez|1993|pop|es
Colgando en Tus Manos|Carlos Baute & Marta Sánchez|2008|balada/pop|es
Tenía Tanto Que Darte|Nena Daconte|2008|pop|es
Sin Miedo a Nada|Álex Ubago|2001|balada|es
Aprendiz|Malú|1998|balada|es
Cuando Tú Vas|Chenoa|2002|pop|es
Dígale|David Bisbal|2004|pop|es
Esclavo de Sus Besos|David Bisbal|2009|pop|es
Paraíso|Dvicio|2014|pop|es
Teléfono|Aitana|2018|pop|es
Los Ángeles|Aitana|2023|pop|es
Mon Amour|zzoilo & Aitana|2020|pop/urbano|es
A un Paso de la Luna|Ana Mena & Rocco Hunt|2020|pop|es
Son de Amores|Andy & Lucas|2003|pop/flamenco|es
No Estamos Lokos|Ketama|1995|flamenco|es
Borriquito|Peret|1971|flamenco|es
Te Estoy Amando Locamente|Las Grecas|1974|flamenco|es
Pienso en Tu Mirá|ROSALÍA|2018|flamenco/pop|es
Saoko|ROSALÍA|2022|urbano|es
Bizcochito|ROSALÍA|2022|urbano|es
Shakira: Bzrp Music Sessions, Vol. 53|Bizarrap & Shakira|2023|pop/electronica|es
Punto G|Quevedo|2022|urbano|es
Playa del Inglés|Quevedo & Myke Towers|2023|urbano|es
Molinos de Viento|Mägo de Oz|1998|metal|es
Los Rockeros Van al Infierno|Barón Rojo|1982|metal|es
Yo Soy Aquel|Raphael|1966|balada|es
La Vida Sigue Igual|Julio Iglesias|1968|balada|es
Hey!|Julio Iglesias|1980|balada|es
Penélope|Joan Manuel Serrat|1969|balada|es
Lucía|Joan Manuel Serrat|1971|balada|es
La Gata Bajo la Lluvia|Rocío Dúrcal|1981|balada|es
Marinero de Luces|Isabel Pantoja|1985|balada|es
Ciega, Sordomuda|Shakira|1998|pop|es
Inevitable|Shakira|1998|rock/pop|es
Te Felicito|Shakira & Rauw Alejandro|2022|pop/urbano|es
TQG|KAROL G & Shakira|2023|urbano|es
Si Antes Te Hubiera Conocido|KAROL G|2024|tropical/urbano|es
Me Porto Bonito|Bad Bunny & Chencho Corleone|2022|urbano|es
Yo Perreo Sola|Bad Bunny|2020|urbano|es
Safaera|Bad Bunny|2020|urbano|es
Ojitos Lindos|Bad Bunny & Bomba Estéreo|2022|urbano/pop|es
Rompe|Daddy Yankee|2005|urbano|es
Lo Que Pasó, Pasó|Daddy Yankee|2004|urbano|es
Dile|Don Omar|2003|urbano|es
Taboo|Don Omar|2011|urbano|es
El Perdón|Nicky Jam & Enrique Iglesias|2015|urbano/pop|es
Hasta el Amanecer|Nicky Jam|2016|urbano|es
X|Nicky Jam & J Balvin|2018|urbano|es
Ginza|J Balvin|2015|urbano|es
Ay Vamos|J Balvin|2014|urbano|es
Safari|J Balvin ft. Pharrell Williams, BIA & Sky|2016|urbano|es
Borró Cassette|Maluma|2015|urbano|es
Se Preparó|Ozuna|2017|urbano|es
La Curiosidad|Jay Wheeler & Myke Towers|2020|urbano|es
Todo de Ti|Rauw Alejandro|2021|urbano/pop|es
Desesperados|Rauw Alejandro & Chencho Corleone|2021|urbano|es
Eres Mía|Romeo Santos|2014|tropical|es
Imitadora|Romeo Santos|2017|tropical|es
Darte un Beso|Prince Royce|2013|tropical|es
La Bachata|Manuel Turizo|2022|tropical|es
Bachata Rosa|Juan Luis Guerra|1990|tropical|es
La Gota Fría|Carlos Vives|1993|tropical|es
Volví a Nacer|Carlos Vives|2012|tropical/pop|es
Mi Tierra|Gloria Estefan|1993|tropical|es
Abriendo Puertas|Gloria Estefan|1995|tropical|es
La Negra Tiene Tumbao|Celia Cruz|2001|tropical|es
El Cantante|Héctor Lavoe|1978|tropical|es
Pedro Navaja|Willie Colón & Rubén Blades|1978|tropical|es
Como la Flor|Selena|1992|tropical|es
Bidi Bidi Bom Bom|Selena|1994|tropical|es
Bailando|Enrique Iglesias ft. Descemer Bueno & Gente de Zona|2014|pop/urbano|es
Duele el Corazón|Enrique Iglesias ft. Wisin|2016|pop/urbano|es
Súbeme la Radio|Enrique Iglesias ft. Descemer Bueno, Zion & Lennox|2017|pop/urbano|es
Experiencia Religiosa|Enrique Iglesias|1995|balada|es
Vuelve|Ricky Martin|1998|balada|es
Vente Pa' Ca|Ricky Martin ft. Maluma|2016|pop/urbano|es
No Me Doy por Vencido|Luis Fonsi|2008|balada|es
Es Por Ti|Juanes|2002|rock/balada|es
Fotografía|Juanes ft. Nelly Furtado|2002|balada/rock|es
En el Muelle de San Blas|Maná|1997|rock/balada|es
Eres|Café Tacvba|2003|rock/pop|es
La Incondicional|Luis Miguel|1989|balada|es
Ahora Te Puedes Marchar|Luis Miguel|1987|pop|es
Suave|Luis Miguel|1993|pop|es
Querida|Juan Gabriel|1984|balada|es
Amor Eterno|Juan Gabriel|1984|balada|es
Amor a la Mexicana|Thalía|1997|pop|es
Y Yo Sigo Aquí|Paulina Rubio|2000|pop|es
Ni Una Sola Palabra|Paulina Rubio|2006|pop|es
Pelo Suelto|Gloria Trevi|1991|pop/rock|es
Me Dediqué a Perderte|Alejandro Fernández|2004|balada|es
Todo Cambió|Camila|2006|balada|es
¡Corre!|Jesse & Joy|2011|balada/pop|es
Te Dejo en Libertad|Ha*Ash|2011|balada|es
Cómo Te Atreves|Morat|2016|pop|es
Besos en Guerra|Morat & Juanes|2018|pop|es
Traicionera|Sebastián Yatra|2016|pop/urbano|es
Pareja del Año|Sebastián Yatra & Myke Towers|2021|pop/urbano|es
Vida de Rico|Camilo|2020|pop|es
Tutu|Camilo & Pedro Capó|2019|pop|es
Qué Hiciste|Jennifer Lopez|2007|pop|es
Loca|Shakira ft. El Cata|2010|pop/urbano|es
Radio Ga Ga|Queen|1984|rock/pop|en
I Want to Break Free|Queen|1984|rock/pop|en
Don't Stop 'Til You Get Enough|Michael Jackson|1979|disco|en
Bad|Michael Jackson|1987|pop|en
Man in the Mirror|Michael Jackson|1987|pop|en
Material Girl|Madonna|1984|pop|en
Vogue|Madonna|1990|pop/electronica|en
Purple Rain|Prince|1984|rock/balada|en
It's My Life|Bon Jovi|2000|rock|en
Welcome to the Jungle|Guns N' Roses|1987|rock|en
November Rain|Guns N' Roses|1991|rock/balada|en
Thunderstruck|AC/DC|1990|rock/metal|en
Nothing Else Matters|Metallica|1991|metal/balada|en
Smoke on the Water|Deep Purple|1972|rock|en
Yesterday|The Beatles|1965|balada/pop|en
Let It Be|The Beatles|1970|rock/balada|en
Paint It Black|The Rolling Stones|1966|rock|en
Another Brick in the Wall, Pt. 2|Pink Floyd|1979|rock|en
Sultans of Swing|Dire Straits|1978|rock|en
With or Without You|U2|1987|rock|en
Roxanne|The Police|1978|rock|en
Come as You Are|Nirvana|1991|rock|en
Don't Look Back in Anger|Oasis|1996|rock|en
Somebody Told Me|The Killers|2004|indie/rock|en
The Scientist|Coldplay|2002|rock/balada|en
Fix You|Coldplay|2005|rock/balada|en
A Sky Full of Stars|Coldplay|2014|pop/electronica|en
Everlong|Foo Fighters|1997|rock|en
Demons|Imagine Dragons|2012|rock/pop|en
Moves Like Jagger|Maroon 5 ft. Christina Aguilera|2011|pop|en
Just the Way You Are|Bruno Mars|2010|pop|en
Locked Out of Heaven|Bruno Mars|2012|pop|en
24K Magic|Bruno Mars|2016|disco/pop|en
Can't Stop the Feeling!|Justin Timberlake|2016|pop/disco|en
Set Fire to the Rain|Adele|2011|pop/balada|en
Halo|Beyoncé|2008|rnb/balada/pop|en
Only Girl (In the World)|Rihanna|2010|electronica/pop|en
Just Dance|Lady Gaga ft. Colby O'Donis|2008|pop/electronica|en
Telephone|Lady Gaga ft. Beyoncé|2009|pop/electronica|en
I Kissed a Girl|Katy Perry|2008|pop|en
Blank Space|Taylor Swift|2014|pop|en
lovely|Billie Eilish & Khalid|2018|pop/balada|en
New Rules|Dua Lipa|2017|pop|en
Don't Start Now|Dua Lipa|2019|pop/disco|en
Starboy|The Weeknd ft. Daft Punk|2016|pop/rnb|en
Wrecking Ball|Miley Cyrus|2013|pop/balada|en
7 rings|Ariana Grande|2019|pop/rnb|en
Señorita|Shawn Mendes & Camila Cabello|2019|pop|en
Havana|Camila Cabello ft. Young Thug|2017|pop|en
Someone You Loved|Lewis Capaldi|2018|balada/pop|en
Take Me to Church|Hozier|2013|indie/rock|en
Hey Brother|Avicii|2013|electronica|en
One Kiss|Calvin Harris & Dua Lipa|2018|electronica/pop|en
The Real Slim Shady|Eminem|2000|rap|en
Love the Way You Lie|Eminem ft. Rihanna|2010|rap|en
Hey Ya!|OutKast|2003|rap/pop/rnb|en
I Gotta Feeling|The Black Eyed Peas|2009|electronica/pop|en
Back to Black|Amy Winehouse|2006|rnb|en
Fallin'|Alicia Keys|2001|rnb|en
Ain't No Sunshine|Bill Withers|1971|rnb|en
Stand by Me|Ben E. King|1961|rnb|en
Celebration|Kool & the Gang|1980|disco|en
Y.M.C.A.|Village People|1978|disco|en
Waterloo|ABBA|1974|pop|en
Your Song|Elton John|1970|balada|en
I'm Still Standing|Elton John|1983|pop/rock|en
Everybody Wants to Rule the World|Tears for Fears|1985|pop|en
Don't Stop Believin'|Journey|1981|rock|en
Wind of Change|Scorpions|1990|rock/balada|en
I Don't Want to Miss a Thing|Aerosmith|1998|rock/balada|en
Never Gonna Give You Up|Rick Astley|1987|pop|en
I Want It That Way|Backstreet Boys|1999|pop|en
Oops!...I Did It Again|Britney Spears|2000|pop|en
Complicated|Avril Lavigne|2002|pop/rock|en
Maneater|Nelly Furtado|2006|pop|en
Angels|Robbie Williams|1997|balada/pop|en
Let Her Go|Passenger|2012|indie/balada|en
Believe|Cher|1998|pop/electronica|en
Barbie Girl|Aqua|1997|pop/electronica|en
The Rhythm of the Night|Corona|1993|electronica|en
Whenever, Wherever|Shakira|2001|pop|en
Hero|Enrique Iglesias|2001|balada|en
Rock Around the Clock|Bill Haley & His Comets|1954|rock|en
My Way|Frank Sinatra|1969|balada|en
What a Wonderful World|Louis Armstrong|1967|balada|en
Have You Ever Seen the Rain|Creedence Clearwater Revival|1970|rock|en
Dreams|Fleetwood Mac|1977|rock/pop|en
Sweet Home Alabama|Lynyrd Skynyrd|1974|rock|en
I Was Made for Lovin' You|KISS|1979|rock/disco|en
Since U Been Gone|Kelly Clarkson|2004|pop/rock|en
I'm Yours|Jason Mraz|2008|pop|en
Circles|Post Malone|2019|pop|en
Sunflower|Post Malone & Swae Lee|2018|pop/rap|en
Kill Bill|SZA|2022|rnb|en
Espresso|Sabrina Carpenter|2024|pop|en
Die With A Smile|Lady Gaga & Bruno Mars|2024|balada/pop|en
APT.|ROSÉ & Bruno Mars|2024|pop|en
`;

export function slug(s) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

// Artista principal (para buscar en Deezer y LRCLIB).
export function mainArtist(artist) {
  return artist.split(/\s+(?:ft\.|feat\.|&)\s+/i)[0].trim();
}

export const CATALOG = RAW.trim().split('\n').map((line) => {
  const [title, artist, year, genre, lang] = line.split('|').map((x) => x.trim());
  const genres = genre.split('/').map((g) => g.trim());
  return { id: slug(`${title}-${artist}`), title, artist, year: Number(year), genre: genres[0], genres, lang };
});

// Nombre del género (o géneros) para mostrar: "Pop / Balada / Cantautor"
export function genreLabel(song) {
  return (song.genres || [song.genre]).map((g) => GENRES[g]).join(' / ');
}

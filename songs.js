// Catálogo de canciones del juego.
// Formato de cada línea:  Título|Artista|Año|género|idioma
// - Año: año del lanzamiento original (disco o single).
// - género: una de las claves de GENRES.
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
Wonderwall|Oasis|1995|rock|en
Mr. Brightside|The Killers|2004|indie|en
Seven Nation Army|The White Stripes|2003|rock|en
Take On Me|a-ha|1985|pop|en
Africa|Toto|1982|rock|en
Like a Prayer|Madonna|1989|pop|en
...Baby One More Time|Britney Spears|1998|pop|en
Toxic|Britney Spears|2003|pop|en
Crazy in Love|Beyoncé ft. Jay-Z|2003|rnb|en
Single Ladies (Put a Ring on It)|Beyoncé|2008|rnb|en
Umbrella|Rihanna ft. Jay-Z|2007|pop|en
Diamonds|Rihanna|2012|pop|en
We Found Love|Rihanna ft. Calvin Harris|2011|electronica|en
Rolling in the Deep|Adele|2010|pop|en
Someone Like You|Adele|2011|balada|en
Hello|Adele|2015|balada|en
Shape of You|Ed Sheeran|2017|pop|en
Thinking Out Loud|Ed Sheeran|2014|balada|en
Perfect|Ed Sheeran|2017|balada|en
Uptown Funk|Mark Ronson ft. Bruno Mars|2014|disco|en
Get Lucky|Daft Punk ft. Pharrell Williams|2013|disco|en
One More Time|Daft Punk|2000|electronica|en
Happy|Pharrell Williams|2013|pop|en
Blinding Lights|The Weeknd|2019|pop|en
Bad Guy|Billie Eilish|2019|pop|en
Levitating|Dua Lipa|2020|pop|en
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
Hotline Bling|Drake|2015|rap|en
Stayin' Alive|Bee Gees|1977|disco|en
I Will Survive|Gloria Gaynor|1978|disco|en
September|Earth, Wind & Fire|1978|disco|en
Superstition|Stevie Wonder|1972|disco|en
Dancing Queen|ABBA|1976|pop|en
Mamma Mia|ABBA|1975|pop|en
Gimme! Gimme! Gimme! (A Man After Midnight)|ABBA|1979|pop|en
Every Breath You Take|The Police|1983|rock|en
Sweet Dreams (Are Made of This)|Eurythmics|1983|pop|en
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
Personal Jesus|Depeche Mode|1989|electronica|en
I Wanna Dance with Somebody (Who Loves Me)|Whitney Houston|1987|pop|en
I Will Always Love You|Whitney Houston|1992|balada|en
My Heart Will Go On|Celine Dion|1997|balada|en
Total Eclipse of the Heart|Bonnie Tyler|1983|balada|en
Careless Whisper|George Michael|1984|balada|en
Wake Me Up Before You Go-Go|Wham!|1984|pop|en
Last Christmas|Wham!|1984|pop|en
All I Want for Christmas Is You|Mariah Carey|1994|pop|en
Wannabe|Spice Girls|1996|pop|en
Everybody (Backstreet's Back)|Backstreet Boys|1997|pop|en
Torn|Natalie Imbruglia|1997|pop|en
Zombie|The Cranberries|1994|rock|en
Losing My Religion|R.E.M.|1991|indie|en
Creep|Radiohead|1992|indie|en
Song 2|Blur|1997|indie|en
Basket Case|Green Day|1994|rock|en
Boulevard of Broken Dreams|Green Day|2004|rock|en
In the End|Linkin Park|2000|rock|en
Numb|Linkin Park|2003|rock|en
Viva La Vida|Coldplay|2008|rock|en
Yellow|Coldplay|2000|rock|en
Radioactive|Imagine Dragons|2012|rock|en
Believer|Imagine Dragons|2017|rock|en
Can't Stop|Red Hot Chili Peppers|2002|rock|en
Californication|Red Hot Chili Peppers|1999|rock|en
Sex on Fire|Kings of Leon|2008|rock|en
Do I Wanna Know?|Arctic Monkeys|2013|indie|en
Pumped Up Kicks|Foster the People|2010|indie|en
Somebody That I Used to Know|Gotye ft. Kimbra|2011|indie|en
Kids|MGMT|2007|indie|en
Take Me Out|Franz Ferdinand|2004|indie|en
Bad Romance|Lady Gaga|2009|pop|en
Poker Face|Lady Gaga|2008|pop|en
Shallow|Lady Gaga & Bradley Cooper|2018|balada|en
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
Hips Don't Lie|Shakira ft. Wyclef Jean|2006|pop|en
Waka Waka (This Time for Africa)|Shakira|2010|pop|en
Livin' la Vida Loca|Ricky Martin|1999|pop|en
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
All of Me|John Legend|2013|balada|en
Stay With Me|Sam Smith|2014|balada|en
Royals|Lorde|2013|pop|en
Chandelier|Sia|2014|pop|en
Cheap Thrills|Sia|2016|pop|en
Despacito|Luis Fonsi ft. Daddy Yankee|2017|urbano|es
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
Chantaje|Shakira ft. Maluma|2016|urbano|es
Mayores|Becky G ft. Bad Bunny|2017|urbano|es
Sin Pijama|Becky G & Natti Natasha|2018|urbano|es
Criminal|Natti Natasha & Ozuna|2017|urbano|es
Con Altura|ROSALÍA & J Balvin ft. El Guincho|2019|urbano|es
DESPECHÁ|ROSALÍA|2022|urbano|es
Malamente|ROSALÍA|2018|flamenco|es
Quevedo: Bzrp Music Sessions, Vol. 52|Bizarrap & Quevedo|2022|urbano|es
Columbia|Quevedo|2023|urbano|es
Tú Me Dejaste De Querer|C. Tangana ft. La Húngara & Niño de Elche|2020|flamenco|es
La Bicicleta|Carlos Vives & Shakira|2016|tropical|es
Robarte un Beso|Carlos Vives & Sebastián Yatra|2017|tropical|es
Tacones Rojos|Sebastián Yatra|2021|pop|es
Ojos Así|Shakira|1998|pop|es
Estoy Aquí|Shakira|1995|pop|es
La Tortura|Shakira ft. Alejandro Sanz|2005|pop|es
Me Enamoré|Shakira|2017|pop|es
Corazón Partío|Alejandro Sanz|1997|pop|es
Amiga Mía|Alejandro Sanz|1997|balada|es
Bulería|David Bisbal|2004|pop|es
Ave María|David Bisbal|2002|pop|es
Lloraré las Penas|David Bisbal|2002|pop|es
Torero|Chayanne|2002|pop|es
María|Ricky Martin|1995|pop|es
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
La Flaca|Jarabe de Palo|1996|rock|es
Depende|Jarabe de Palo|1998|rock|es
Rosas|La Oreja de Van Gogh|2003|pop|es
Puedes Contar Conmigo|La Oreja de Van Gogh|2003|pop|es
La Playa|La Oreja de Van Gogh|2000|pop|es
Sobreviviré|Mónica Naranjo|2000|pop|es
Insurrección|El Último de la Fila|1988|rock|es
La Chica de Ayer|Nacha Pop|1980|pop|es
Cadillac Solitario|Loquillo y Los Trogloditas|1983|rock|es
Escuela de Calor|Radio Futura|1984|rock|es
Enamorado de la Moda Juvenil|Radio Futura|1980|pop|es
Ni Tú Ni Nadie|Alaska y Dinarama|1984|pop|es
A Quién Le Importa|Alaska y Dinarama|1986|pop|es
Bailando|Alaska y los Pegamoides|1982|pop|es
Me Colé en una Fiesta|Mecano|1982|pop|es
Hijo de la Luna|Mecano|1986|pop|es
Cruz de Navajas|Mecano|1986|pop|es
Mujer Contra Mujer|Mecano|1988|pop|es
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
Princesas|Pereza|2005|rock|es
Zapatillas|El Canto del Loco|2005|rock|es
La Raja de Tu Falda|Estopa|1999|flamenco|es
Como Camarón|Estopa|1999|flamenco|es
Me Quedo Contigo|Los Chunguitos|1980|flamenco|es
Volando Voy|Camarón de la Isla|1979|flamenco|es
Bamboleo|Gipsy Kings|1987|flamenco|es
Ella|Bebe|2004|pop|es
Malo|Bebe|2004|pop|es
Aserejé|Las Ketchup|2002|pop|es
Lo Malo|Aitana & Ana Guerra|2018|pop|es
SloMo|Chanel|2022|pop|es
Ay Mamá|Rigoberta Bandini|2022|pop|es
Rayando el Sol|Maná|1990|rock|es
Oye Mi Amor|Maná|1992|rock|es
Vivir Sin Aire|Maná|1992|rock|es
Clavado en un Bar|Maná|1997|rock|es
Mariposa Traicionera|Maná|2002|rock|es
Labios Compartidos|Maná|2006|rock|es
Corazón Espinado|Santana ft. Maná|1999|rock|es
De Música Ligera|Soda Stereo|1990|rock|es
Persiana Americana|Soda Stereo|1986|rock|es
Lamento Boliviano|Enanitos Verdes|1994|rock|es
La Bamba|Los Lobos|1987|rock|es
La Camisa Negra|Juanes|2004|rock|es
A Dios le Pido|Juanes|2002|rock|es
Me Enamora|Juanes|2007|rock|es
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
  return { id: slug(`${title}-${artist}`), title, artist, year: Number(year), genre, lang };
});

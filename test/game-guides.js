/* Concise game guides, based on the current game rules. */
(function(){
 const guides = {
  "guesswho": {
    "en": [
      "2 players",
      "Find your opponent’s secret character before they find yours.",
      [
        "Each player chooses a secret from the same board.",
        "On your turn, ask a yes/no question and eliminate characters that do not fit.",
        "On your turn, select a character to make a guess."
      ],
      "The first correct guess wins. A wrong guess ends your turn.",
      "Example: “Does your character wear glasses?”"
    ],
    "fr": [
      "2 joueurs",
      "Trouve le personnage secret adverse avant que ton adversaire ne trouve le tien.",
      [
        "Chaque joueur choisit un personnage secret sur le même plateau.",
        "À ton tour, pose une question oui/non et élimine les personnages qui ne correspondent pas.",
        "À ton tour, sélectionne un personnage pour faire une proposition."
      ],
      "La première bonne réponse gagne. Une erreur termine ton tour.",
      "Exemple : « Ton personnage porte-t-il des lunettes ? »"
    ],
    "es": [
      "2 jugadores",
      "Descubre el personaje secreto rival antes de que descubra el tuyo.",
      [
        "Cada jugador elige un personaje secreto del mismo tablero.",
        "En tu turno, haz una pregunta de sí/no y descarta los personajes que no encajen.",
        "En tu turno, selecciona un personaje para dar tu respuesta."
      ],
      "La primera respuesta correcta gana. Un error termina tu turno.",
      "Ejemplo: «¿Tu personaje lleva gafas?»"
    ]
  },
  "undercover": {
    "en": [
      "3–12 players",
      "Find the impostors without revealing your secret word.",
      [
        "Citizens share a word; Undercover receives a similar word. Mr. White, if enabled, gets no word.",
        "Give clues in turn, discuss, then vote to eliminate a suspect.",
        "Repeat until a side wins. An eliminated Mr. White can guess the citizens’ word."
      ],
      "Citizens win by eliminating all impostors. Otherwise, impostors win when only two players remain or no citizen remains.",
      "Mr. White wins alone by correctly guessing the word when eliminated."
    ],
    "fr": [
      "3 à 12 joueurs",
      "Repère les imposteurs sans révéler ton mot secret.",
      [
        "Les citoyens ont le même mot ; les Undercover ont un mot proche. Mr. White, s’il est activé, n’a pas de mot.",
        "Donnez chacun un indice, discutez, puis votez pour éliminer un suspect.",
        "Répétez jusqu’à la victoire d’un camp. Mr. White éliminé peut deviner le mot des citoyens."
      ],
      "Les citoyens gagnent en éliminant tous les imposteurs. Sinon, les imposteurs gagnent lorsqu’il ne reste que deux joueurs ou aucun citoyen.",
      "Mr. White gagne seul s’il devine le mot au moment de son élimination."
    ],
    "es": [
      "3 a 12 jugadores",
      "Detecta a los impostores sin revelar tu palabra secreta.",
      [
        "Los civiles comparten una palabra; los Undercover reciben una parecida. Mr. White, si está activado, no recibe ninguna.",
        "Dad pistas por turnos, debatid y votad para eliminar a un sospechoso.",
        "Repetid hasta que gane un bando. Al ser eliminado, Mr. White puede adivinar la palabra de los civiles."
      ],
      "Los civiles ganan si eliminan a todos los impostores. Si no, los impostores ganan cuando quedan dos jugadores o ningún civil.",
      "Mr. White gana en solitario si acierta la palabra al ser eliminado."
    ]
  },
  "battle": {
    "en": [
      "3–12 players",
      "Find opponents’ secrets and finish with the most points.",
      [
        "Everyone chooses a secret character. Each opponent has a separate board you can mark.",
        "Ask one yes/no question on your turn; all opponents answer. Use each answer on the matching board.",
        "Guess a rival’s character on your turn. An incorrect guess uses your turn."
      ],
      "Correct guesses score points; the highest score wins when at most one secret remains.",
      "Earlier discoveries are worth more points."
    ],
    "fr": [
      "3 à 12 joueurs",
      "Trouve les secrets adverses et termine avec le plus de points.",
      [
        "Chacun choisit un personnage secret. Tu disposes d’un plateau distinct pour chaque adversaire.",
        "À ton tour, pose une question oui/non : tous les adversaires répondent. Utilise chaque réponse sur le bon plateau.",
        "À ton tour, devine le personnage d’un adversaire. Une erreur utilise ton tour."
      ],
      "Les bonnes réponses rapportent des points ; le meilleur score gagne lorsqu’il reste au plus un secret.",
      "Les secrets découverts tôt rapportent davantage de points."
    ],
    "es": [
      "3 a 12 jugadores",
      "Descubre los secretos rivales y termina con más puntos.",
      [
        "Cada jugador elige un personaje secreto. Tienes un tablero independiente para cada rival.",
        "En tu turno, haz una pregunta de sí/no: todos los rivales responden. Usa cada respuesta en su tablero.",
        "En tu turno, adivina el personaje de un rival. Un error consume tu turno."
      ],
      "Los aciertos dan puntos; gana la puntuación más alta cuando queda como máximo un secreto.",
      "Descubrir secretos antes da más puntos."
    ]
  },
  "race": {
    "en": [
      "3–12 players",
      "As a hunter, be the first to find the target’s character.",
      [
        "One player is the Target and knows the secret; everyone else is a hunter.",
        "Hunters take turns asking yes/no questions. The Target answers publicly.",
        "Hunters can guess at any time; each wrong guess costs one life. Lives and questions are configurable."
      ],
      "The first hunter to guess correctly wins. The Target wins if all hunters run out of lives.",
      "By default, each hunter has 3 lives and 8 questions."
    ],
    "fr": [
      "3 à 12 joueurs",
      "En tant que chasseur, sois le premier à trouver le personnage de la cible.",
      [
        "Un joueur est la cible et connaît le secret ; les autres sont chasseurs.",
        "Les chasseurs posent chacun leur tour une question oui/non. La cible répond publiquement.",
        "Un chasseur peut proposer une réponse à tout moment ; chaque erreur coûte une vie. Vies et questions sont réglables."
      ],
      "Le premier chasseur qui trouve gagne. La cible gagne si tous les chasseurs perdent leurs vies.",
      "Par défaut : 3 vies et 8 questions par chasseur."
    ],
    "es": [
      "3 a 12 jugadores",
      "Como cazador, sé el primero en descubrir el personaje del objetivo.",
      [
        "Un jugador es el objetivo y conoce el secreto; los demás son cazadores.",
        "Los cazadores hacen preguntas de sí/no por turnos. El objetivo responde en público.",
        "Los cazadores pueden adivinar en cualquier momento; cada fallo cuesta una vida. Las vidas y preguntas se pueden ajustar."
      ],
      "Gana el primer cazador que acierte. El objetivo gana si todos los cazadores pierden sus vidas.",
      "Por defecto: 3 vidas y 8 preguntas por cazador."
    ]
  },
  "blur": {
    "en": [
      "1–12 players",
      "Identify a blurred character or anime cover as early as possible.",
      [
        "Choose characters or covers in the room settings.",
        "Type your answer while the image becomes clearer over five stages.",
        "A correct answer scores 5 to 1 base points depending on the stage; the first three correct players receive +3, +2 and +1."
      ],
      "After all rounds, the highest score wins.",
      "Example: first correct answer at stage 1 = 5 + 3 = 8 points."
    ],
    "fr": [
      "1 à 12 joueurs",
      "Identifie un personnage ou une affiche d’anime flouté le plus tôt possible.",
      [
        "Choisis le mode personnages ou affiches dans les paramètres du salon.",
        "Saisis ta réponse pendant que l’image se précise en cinq étapes.",
        "Une bonne réponse vaut de 5 à 1 point selon l’étape ; les trois premières réponses correctes reçoivent +3, +2 et +1."
      ],
      "Après tous les rounds, le meilleur score gagne.",
      "Exemple : première bonne réponse à l’étape 1 = 5 + 3 = 8 points."
    ],
    "es": [
      "1 a 12 jugadores",
      "Identifica un personaje o una portada de anime borrosa lo antes posible.",
      [
        "Elige personajes o portadas en los ajustes de la sala.",
        "Escribe tu respuesta mientras la imagen se aclara en cinco etapas.",
        "Un acierto vale de 5 a 1 punto según la etapa; los tres primeros en acertar reciben +3, +2 y +1."
      ],
      "Tras todas las rondas, gana la puntuación más alta.",
      "Ejemplo: primer acierto en la etapa 1 = 5 + 3 = 8 puntos."
    ]
  },
  "hotcold": {
    "en": [
      "2–12 players",
      "Find the hidden character using the hider’s hot-or-cold ratings.",
      [
        "One player hides a character; everyone else submits character guesses.",
        "The hider rates each guess from 0 to 100. An exact match is detected automatically.",
        "Everyone takes a turn hiding. The room can use shared or individual guesses."
      ],
      "Individual: fewest total guesses wins. Shared: highest total rating wins.",
      "Shared mode needs at least 3 players; with 2, the game uses individual mode."
    ],
    "fr": [
      "2 à 12 joueurs",
      "Trouve le personnage caché grâce aux indices chaud/froid du cacheur.",
      [
        "Un joueur cache un personnage ; les autres proposent des personnages.",
        "Le cacheur note chaque proposition de 0 à 100. Une réponse exacte est détectée automatiquement.",
        "Chacun cache un personnage à son tour. Les propositions peuvent être partagées ou individuelles."
      ],
      "Individuel : le moins de propositions gagne. Partagé : le plus grand total de points gagne.",
      "Le mode partagé nécessite au moins 3 joueurs ; à 2, le mode individuel est utilisé."
    ],
    "es": [
      "2 a 12 jugadores",
      "Encuentra el personaje oculto con las pistas frío/caliente de quien lo esconde.",
      [
        "Un jugador esconde un personaje; los demás proponen personajes.",
        "Quien lo esconde puntúa cada propuesta de 0 a 100. Un acierto exacto se detecta automáticamente.",
        "Todos esconden un personaje por turnos. Las propuestas pueden ser compartidas o individuales."
      ],
      "Individual: gana quien haga menos propuestas. Compartido: gana la puntuación total más alta.",
      "El modo compartido necesita al menos 3 jugadores; con 2 se usa el individual."
    ]
  },
  "codenames": {
    "en": [
      "4–12 players",
      "Find all your team’s agents while avoiding the assassin.",
      [
        "Split into two teams. Each Ninja sees the hidden colours on the 24-character board.",
        "The Ninja gives a clue and selects the targeted cards; teammates reveal cards based on the clue.",
        "A correct pick keeps the turn going. A neutral or opposing card ends it; a perfect sequence earns bonus picks."
      ],
      "The first team to reveal all its agents wins. Revealing the assassin immediately loses the game.",
      "Example: “sword ×2” suggests two characters linked to swords. A clue cannot contain a visible character name."
    ],
    "fr": [
      "4 à 12 joueurs",
      "Retrouve tous les agents de ton équipe sans révéler l’assassin.",
      [
        "Formez deux équipes. Chaque Ninja voit les couleurs cachées du plateau de 24 personnages.",
        "Le Ninja donne un indice et sélectionne les cartes visées ; ses coéquipiers révèlent des cartes grâce à cet indice.",
        "Une bonne carte prolonge le tour. Une carte neutre ou adverse l’arrête ; une série parfaite donne des propositions bonus."
      ],
      "La première équipe à révéler tous ses agents gagne. Révéler l’assassin fait perdre immédiatement.",
      "Exemple : « épée ×2 » suggère deux personnages liés aux épées. L’indice ne peut pas contenir un nom visible."
    ],
    "es": [
      "4 a 12 jugadores",
      "Encuentra todos los agentes de tu equipo sin revelar al asesino.",
      [
        "Formad dos equipos. Cada Ninja ve los colores ocultos del tablero de 24 personajes.",
        "El Ninja da una pista y selecciona las cartas a las que se refiere; sus compañeros revelan cartas según la pista.",
        "Un acierto mantiene el turno. Una carta neutral o rival lo termina; una serie perfecta da intentos extra."
      ],
      "Gana el primer equipo que revele todos sus agentes. Revelar al asesino supone una derrota inmediata.",
      "Ejemplo: «espada ×2» sugiere dos personajes relacionados con espadas. La pista no puede contener un nombre visible."
    ]
  },
  "bingo": {
    "en": ["1–12 players", "Tick the most squares of a grid everyone shares.", ["On your turn, look at the free squares: type of anime, era, looks, studio…", "Type a character that fits as many of them as possible. It ticks them all at once, in your color.", "If it fits no free square, or was already played, try another one before time runs out."], "The game ends when the grid is full, or when everyone passes twice in a row. The most squares wins.", "In solo, fill the grid with as few characters as you can. Tap a square to read what it means. The room settings offer grids from 3×3 to 6×6."],
    "fr": ["1 à 12 joueurs", "Coche le plus de cases d’une grille commune à tout le monde.", ["À ton tour, regarde les cases libres : type d’animé, époque, apparence, studio…", "Écris un personnage qui correspond au plus de cases possible. Il les coche toutes d’un coup, à ta couleur.", "S’il ne correspond à aucune case libre, ou s’il a déjà été joué, essaie-en un autre avant la fin du temps."], "La partie s’arrête quand la grille est pleine, ou quand tout le monde passe deux fois de suite. Le plus de cases gagne.", "En solo, remplis la grille avec le moins de personnages possible. Touche une case pour lire ce qu’elle veut dire. Les réglages du salon proposent des grilles de 3×3 à 6×6."],
    "es": ["1 a 12 jugadores", "Marca el mayor número de casillas de un cartón común.", ["En tu turno, mira las casillas libres: tipo de anime, época, apariencia, estudio…", "Escribe un personaje que encaje en todas las que puedas. Las marca todas a la vez, con tu color.", "Si no encaja en ninguna casilla libre, o ya se ha jugado, prueba otro antes de que acabe el tiempo."], "La partida termina cuando el cartón está lleno, o cuando todos pasan dos veces seguidas. Gana quien tenga más casillas.", "En solitario, llena el cartón con el menor número de personajes posible. Toca una casilla para leer qué significa. Los ajustes de la sala ofrecen cartones de 3×3 a 6×6."]
  },
  "color": {
    "en": ["1–12 players", "Get as close as you can to the real color of the picture.", ["Part of an anime character has turned gray: the hair, the eyes, a jacket…", "Everyone mixes the color at the same time. Tap a ready-made color, then adjust hue, saturation and lightness: the picture changes live.", "Lock it in. You can still change it until time runs out. The table then shows everyone’s color and percentage."], "Points: the highest total wins. Hearts: the furthest color of the round loses a heart, last one standing wins. In solo, beat your best score.", "In teams, the round score is the average of the members, so uneven teams stay fair. No answer counts as 0%."],
    "fr": ["1 à 12 joueurs", "Approche-toi le plus possible de la vraie couleur de l’image.", ["Une partie d’un personnage d’animé est devenue grise : les cheveux, les yeux, une veste…", "Tout le monde règle la couleur en même temps. Touche une couleur toute prête, puis ajuste la teinte, la saturation et la luminosité : l’image change en direct.", "Valide. Tu peux encore changer jusqu’à la fin du temps. Le tableau montre ensuite la couleur et le pourcentage de chacun."], "Points : le meilleur total gagne. Cœurs : la couleur la plus éloignée de la manche perd un cœur, le dernier en jeu gagne. En solo, bats ton record.", "En équipe, le score de la manche est la moyenne des membres : des équipes inégales restent à égalité de chances. Sans réponse, c’est 0 %."],
    "es": ["1 a 12 jugadores", "Acércate todo lo posible al color real de la imagen.", ["Una parte de un personaje de anime se ha vuelto gris: el pelo, los ojos, una chaqueta…", "Todos ajustan el color a la vez. Toca un color ya preparado y ajusta el tono, la saturación y la luminosidad: la imagen cambia en directo.", "Confirma. Aún puedes cambiar hasta que se acabe el tiempo. La tabla muestra después el color y el porcentaje de cada uno."], "Puntos: gana el mejor total. Corazones: el color más lejano de la ronda pierde un corazón y gana quien quede en pie. En solitario, supera tu récord.", "En equipo, la puntuación de la ronda es la media de los miembros, así que los equipos desiguales siguen siendo justos. Sin respuesta cuenta como 0 %."]
  },
  "niche": {
    "en": ["1–12 players", "Give the least known answer that still fits the category.", ["Read the category. It is the same for everyone.", "Secretly type a character or an anime that fits it. You can change your answer until time runs out.", "The table reveals the answers one by one: 10 points for the best known, up to 100 for the most niche."], "The highest total after the last round wins. In solo, beat your best score.", "Same answer as someone else? Half points. The most niche answer of the round gets +10. If an answer is not on our list, the other players vote."],
    "fr": ["1 à 12 joueurs", "Donne la réponse la moins connue qui correspond quand même à la catégorie.", ["Lis la catégorie. C’est la même pour tout le monde.", "Écris en secret un personnage ou un animé qui correspond. Tu peux changer jusqu’à la fin du temps.", "Le tableau révèle les réponses une par une : 10 points pour la plus connue, jusqu’à 100 pour la plus niche."], "Le meilleur total après la dernière manche gagne. En solo, bats ton meilleur score.", "La même réponse que quelqu’un d’autre ? Points divisés par 2. La plus niche de la manche gagne +10. Si une réponse n’est pas dans notre liste, les autres joueurs votent."],
    "es": ["1 a 12 jugadores", "Da la respuesta menos conocida que siga encajando en la categoría.", ["Lee la categoría. Es la misma para todos.", "Escribe en secreto un personaje o un anime que encaje. Puedes cambiar hasta que se acabe el tiempo.", "La tabla revela las respuestas una a una: 10 puntos para la más conocida y hasta 100 para la más nicho."], "Gana el mejor total tras la última ronda. En solitario, supera tu récord.", "¿La misma respuesta que otra persona? Mitad de puntos. La más nicho de la ronda gana +10. Si una respuesta no está en nuestra lista, votan los demás."]
  },
  "wordbomb": {
    "en": ["1–12 players", "Type a character or an anime that contains the letters shown before the bomb goes off.", ["When it is your turn, read the letters above the bomb.", "Type a name that contains them. A first name, a last name or a nickname is enough, and small typos are accepted.", "The circle around the bomb is your timer. If it runs out, the bomb goes off and you lose a life."], "The last player with a life left wins. In solo, hold on for as many answers as you can.", "Each character counts only once per game, letters get rarer and the fuse gets shorter. Use every letter of the alphabet except Q and X in your answers to gain a life; then each letter twice, then three times…"],
    "fr": ["1 à 12 joueurs", "Écris un personnage ou un animé qui contient les lettres affichées avant que la bombe explose.", ["À ton tour, lis les lettres au-dessus de la bombe.", "Écris un nom qui les contient. Un prénom, un nom de famille ou un surnom suffit, et les petites fautes sont acceptées.", "Le cercle autour de la bombe est ton chrono. S’il se vide, la bombe explose et tu perds une vie."], "Le dernier joueur à qui il reste une vie gagne. En solo, tiens le plus de réponses possible.", "Chaque personnage ne compte qu’une fois par partie, les lettres deviennent plus rares et la mèche plus courte. Utilise toutes les lettres de l’alphabet sauf Q et X dans tes réponses pour gagner une vie, puis chaque lettre 2 fois, puis 3 fois…"],
    "es": ["1 a 12 jugadores", "Escribe un personaje o un anime que contenga las letras mostradas antes de que explote la bomba.", ["En tu turno, lee las letras encima de la bomba.", "Escribe un nombre que las contenga. Basta un nombre, un apellido o un apodo, y se aceptan pequeñas erratas.", "El círculo alrededor de la bomba es tu tiempo. Si se vacía, la bomba explota y pierdes una vida."], "Gana el último jugador con vidas. En solitario, aguanta todas las respuestas que puedas.", "Cada personaje cuenta una sola vez por partida, las letras son cada vez más raras y la mecha más corta. Usa todas las letras del alfabeto menos Q y X en tus respuestas para ganar una vida; luego cada letra 2 veces, después 3…"]
  },
  "snapshot": {
    "en": [
      "1–12 players",
      "Name the anime from its images before the other players.",
      [
        "Each round reveals up to four images from the same anime, one stage at a time.",
        "Type the anime title; at the last stage, a partial title hint appears.",
        "A correct answer scores 4 to 1 base points by stage; the first three correct players receive +3, +2 and +1."
      ],
      "After all rounds, the highest score wins.",
      "Example: first correct answer at stage 1 = 4 + 3 = 7 points."
    ],
    "fr": [
      "1 à 12 joueurs",
      "Trouve le titre de l’anime à partir de ses images avant les autres.",
      [
        "Chaque round révèle jusqu’à quatre images d’un même anime, étape par étape.",
        "Saisis le titre de l’anime ; à la dernière étape, un indice partiel apparaît.",
        "Une bonne réponse vaut de 4 à 1 point selon l’étape ; les trois premières réponses correctes reçoivent +3, +2 et +1."
      ],
      "Après tous les rounds, le meilleur score gagne.",
      "Exemple : première bonne réponse à l’étape 1 = 4 + 3 = 7 points."
    ],
    "es": [
      "1 a 12 jugadores",
      "Adivina el título del anime a partir de sus imágenes antes que los demás.",
      [
        "Cada ronda revela hasta cuatro imágenes del mismo anime, una etapa a la vez.",
        "Escribe el título del anime; en la última etapa aparece una pista parcial.",
        "Un acierto vale de 4 a 1 punto según la etapa; los tres primeros en acertar reciben +3, +2 y +1."
      ],
      "Tras todas las rondas, gana la puntuación más alta.",
      "Ejemplo: primer acierto en la etapa 1 = 4 + 3 = 7 puntos."
    ]
  }
};
 const annotations={"guesswho":{"pos":[[74,19],[75,38],[14,84]],"fr":["Pose ta question ici, puis lis la réponse.","Barre les personnages incompatibles sur ton plateau.","Ton personnage secret : ton adversaire essaie aussi de le trouver."],"en":["Ask your question here, then read the answer.","Cross out incompatible characters on your board.","Your secret character: your opponent is trying to find it too."],"es":["Haz tu pregunta aquí y lee la respuesta.","Descarta en tu tablero los personajes que no encajen.","Tu personaje secreto: tu rival también intenta encontrarlo."]},"undercover":{"pos":[[52,25],[27,57],[50,78]],"fr":["Ton mot est secret : décris-le sans le dire.","Chacun donne un indice à son tour.","Compare les indices, puis vote pour un suspect."],"en":["Your word is secret: describe it without saying it.","Everyone gives a clue in turn.","Compare clues, then vote for a suspect."],"es":["Tu palabra es secreta: descríbela sin decirla.","Cada jugador da una pista por turnos.","Compara las pistas y vota a un sospechoso."]},"battle":{"pos":[[24,16],[17,28],[52,72]],"fr":["Ton personnage secret et tes points.","Choisis un adversaire pour afficher son plateau.","Élimine les personnages selon ses réponses."],"en":["Your secret character and your points.","Choose a rival to view their board.","Eliminate characters using their answers."],"es":["Tu personaje secreto y tus puntos.","Elige un rival para ver su tablero.","Descarta personajes según sus respuestas."]},"race":{"pos":[[51,12],[60,31],[53,65]],"fr":["Les cœurs indiquent les vies des chasseurs.","Pose une question à ton tour.","Devine à tout moment : une erreur coûte une vie."],"en":["Hearts show each hunter’s lives.","Ask a question on your turn.","Guess at any time: a wrong answer costs a life."],"es":["Los corazones indican las vidas de cada cazador.","Haz una pregunta en tu turno.","Adivina en cualquier momento: un error cuesta una vida."]},"blur":{"pos":[[60,8],[50,35],[48,83]],"fr":["Les étapes indiquent combien de points restent.","L’image floue se précise progressivement.","Saisis le nom dès que tu reconnais l’image."],"en":["The stage shows how many base points remain.","The blurred image gradually becomes clearer.","Enter the name as soon as you recognize it."],"es":["La etapa indica los puntos base disponibles.","La imagen borrosa se aclara poco a poco.","Escribe el nombre en cuanto la reconozcas."]},"hotcold":{"pos":[[39,37],[33,76],[87,67]],"fr":["Propose ici un personnage à chercher.","Le cacheur note la proximité : plus le score est haut, plus tu es proche.","Retrouve les propositions et leurs notes dans l’historique."],"en":["Enter a character guess here.","The hider rates similarity: a higher score means closer.","Review the guesses and ratings in the history."],"es":["Propón aquí un personaje.","Quien esconde puntúa la cercanía: cuanto mayor, más cerca.","Consulta las propuestas y sus puntuaciones en el historial."]},"codenames":{"pos":[[50,8],[50,23],[46,63]],"fr":["Les compteurs indiquent les agents restants.","Le Ninja donne un indice et le nombre de cartes visées.","Les coéquipiers choisissent les cartes ; attention à l’assassin caché. Vue montrée : coéquipier."],"en":["Counters show the agents still to find.","The Ninja gives a clue and its target count.","Teammates pick cards; beware the hidden assassin. Shown: teammate view."],"es":["Los contadores indican los agentes restantes.","El Ninja da una pista y el número de cartas relacionadas.","El equipo elige cartas; cuidado con el asesino oculto. Vista: compañero."]},"bingo":{"pos":[[4,24],[72,30],[72,62]],"fr":["La grille : une case cochée prend la couleur du joueur.","Écris un personnage quand c’est ton tour.","Le dernier personnage joué et les cases qu’il a cochées."],"en":["The grid: a ticked square takes the player’s color.","Type a character when it is your turn.","The last character played and the squares it ticked."],"es":["El cartón: una casilla marcada toma el color del jugador.","Escribe un personaje cuando sea tu turno.","El último personaje jugado y las casillas que marcó."]},"color":{"pos":[[20,30],[69,35],[42,56]],"fr":["La partie de l’image dont il faut retrouver la couleur.","La vraie couleur à côté de la tienne.","La couleur et la précision de chacun."],"en":["The part of the picture whose color you must find.","The real color next to yours.","Everyone’s color and match."],"es":["La parte de la imagen cuyo color hay que encontrar.","El color real junto al tuyo.","El color y el acierto de cada uno."]},"niche":{"pos":[[26,23],[29,51],[48,53]],"fr":["La catégorie de la manche.","Un exemple de réponse, révélée à la fin du temps.","En bas du tableau : la plus niche, qui rapporte le plus."],"en":["The category for this round.","A sample answer, revealed when time runs out.","Bottom of the table: the most niche one, worth the most."],"es":["La categoría de la ronda.","Un ejemplo de respuesta, revelada al acabar el tiempo.","Abajo de la tabla: la más nicho, la que más puntúa."]},"wordbomb":{"pos":[[50,20],[46,94],[53,50]],"fr":["Les lettres à placer sont sur la plaque.","Écris ta réponse ici, puis envoie-la.","Le cercle se vide : c’est le temps qu’il te reste."],"en":["The letters to use are on the plate.","Type your answer here, then send it.","The circle empties: that is the time you have left."],"es":["Las letras que debes usar están en la placa.","Escribe aquí tu respuesta y envíala.","El círculo se vacía: es el tiempo que te queda."]},"snapshot":{"pos":[[64,8],[31,33],[43,75]],"fr":["Quatre étapes révèlent les images au fil du temps.","Observe les images d’un même anime.","Saisis son titre : plus tu trouves tôt, plus tu marques."],"en":["Four stages reveal images over time.","Look at the images from the same anime.","Enter its title: the earlier you solve, the more you score."],"es":["Las imágenes se revelan en cuatro etapas.","Observa las imágenes del mismo anime.","Escribe el título: cuanto antes aciertes, más puntos."]}};
 const labels={en:['OBJECTIVE','How to play','How to win','Good to know','Example gameplay · French interface','Enlarge image','Close image','In the game','Step'],fr:['OBJECTIF','Comment jouer','Pour gagner','À retenir','Exemple de partie · interface en français','Agrandir l’image','Fermer l’image','En partie','Étape'],es:['OBJETIVO','Cómo jugar','Cómo ganar','A tener en cuenta','Ejemplo de partida · interfaz en francés','Ampliar imagen','Cerrar imagen','En la partida','Paso']};
 function escape(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
 function ic(n){return '<svg class="ic" aria-hidden="true"><use href="#i-'+n+'"/></svg>';}
 /* Tutoriel en diaporama illustré par la vraie capture du jeu.
    0 objectif (capture entière) · 1-3 étapes (zoom sur la zone annotée) · 4 victoire et astuce. */
 const RATIO={battle:1408/756,blur:1408/756,codenames:1408/756,guesswho:1408/756,hotcold:1408/616,race:1408/756,snapshot:1408/606,undercover:1408/711,wordbomb:1408/756,niche:1408/756,bingo:1408/756,color:1408/756};
 const slideLabels={en:['Step','of','Tap the image to enlarge it'],fr:['Étape','sur','Touche l’image pour l’agrandir'],es:['Paso','de','Toca la imagen para ampliarla']};
 function camera(id,idx){
  const pos=annotations[id].pos;
  if(idx<1||idx>3)return {s:1,x:0,y:0,pin:-1};
  const p=pos[idx-1],sc=window.matchMedia&&matchMedia('(max-width:640px)').matches?2.1:1.9;
  const cl=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  return {s:sc,x:cl(50-p[0]*sc,100-100*sc,0),y:cl(50-p[1]*sc,100-100*sc,0),pin:idx-1};
 }
 window.sakuGameGuide=function(id){const g=guides[id];if(!g)return null;const lang=(window.SAKU_I18N&&window.SAKU_I18N.lang)||'en', v=g[lang]||g.en, l=labels[lang]||labels.en, sl=slideLabels[lang]||slideLabels.en, anno=annotations[id], notes=anno[lang]||anno.en;
  function text(idx){
   if(idx===0)return '<span class="gs-eyebrow">'+l[0]+'</span><p class="gs-lead">'+escape(v[1])+'</p><span class="gs-players">'+escape(v[0])+'</span>';
   if(idx<=3)return '<span class="gs-eyebrow">'+l[1]+' · '+sl[0]+' '+idx+' '+sl[1]+' 3</span><p class="gs-step"><span class="gs-num" aria-hidden="true">'+idx+'</span>'+escape(v[2][idx-1])+'</p>';
   return '<div class="gs-win"><span class="guide-end-icon">'+ic('trophy')+'</span><div><h4>'+l[2]+'</h4><p>'+escape(v[3])+'</p></div></div><div class="gs-tip"><span class="guide-end-icon">'+ic('info')+'</span><div><h4>'+l[3]+'</h4><p>'+escape(v[4])+'</p></div></div>';
  }
  function mount(root,idx){
   let stage=root.querySelector('.gs-stage');
   if(!stage||stage.dataset.game!==id||stage.dataset.lang!==lang){
    root.innerHTML='<div class="gs-stage guide-v2" data-game="'+id+'" data-lang="'+lang+'"><div class="gs-media"><button type="button" class="gs-frame" style="aspect-ratio:'+RATIO[id]+'" onclick="sakuGuideImage(\''+id+'\')" aria-label="'+escape(l[5])+'"><span class="gs-zoom"><img src="guide-images/'+id+'.jpg?v=232" alt="'+escape(l[4])+'">'+anno.pos.map((p,i)=>'<span class="guide-pin gs-pin" data-i="'+i+'" style="left:'+p[0]+'%;top:'+p[1]+'%" aria-hidden="true">'+(i+1)+'</span>').join('')+'</span><span class="guide-image-zoom" aria-hidden="true">⤢</span></button><span class="gs-callout" aria-live="polite"></span><span class="gs-caption">'+escape(l[4])+' · '+escape(sl[2])+'</span></div><div class="gs-text" aria-live="polite"></div></div>';
    stage=root.querySelector('.gs-stage');
   }
   const cam=camera(id,idx),zoom=stage.querySelector('.gs-zoom'),call=stage.querySelector('.gs-callout'),txt=stage.querySelector('.gs-text');
   zoom.style.setProperty('--s',cam.s);zoom.style.transform='translate('+cam.x+'%,'+cam.y+'%) scale('+cam.s+')';
   stage.querySelectorAll('.gs-pin').forEach(p=>p.classList.toggle('on',+p.dataset.i===cam.pin));
   stage.classList.toggle('gs-zoomed',cam.pin>=0);stage.dataset.slide=idx<1?'goal':idx>3?'end':'step';
   call.innerHTML=cam.pin>=0?'<b>'+(cam.pin+1)+'</b><span>'+escape(notes[cam.pin])+'</span>':'';
   txt.classList.remove('gs-in');void txt.offsetWidth;txt.innerHTML=text(idx);txt.classList.add('gs-in');
  }
  return {players:v[0],slides:5,mount:mount};
 };
 /* Page Règles : nombre de joueurs sur chaque carte, dans la langue courante. */
 function decorateRuleCards(){const lang=(window.SAKU_I18N&&window.SAKU_I18N.lang)||'en';document.querySelectorAll('#gamesMenuScreen .game-card[data-game]').forEach(card=>{const g=guides[card.dataset.game];if(!g)return;const v=g[lang]||g.en;let chip=card.querySelector('.game-card-players');if(!chip){chip=document.createElement('span');chip.className='game-card-players';chip.setAttribute('data-noi18n','');const img=card.querySelector('.game-card-img');(img||card).appendChild(chip);}chip.textContent=v[0];});}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',decorateRuleCards);else decorateRuleCards();
 window.addEventListener('saku-lang-change',()=>setTimeout(decorateRuleCards,0));
 window.sakuGuideImage=function(id){if(!guides[id])return;const lang=(window.SAKU_I18N&&window.SAKU_I18N.lang)||'en',l=labels[lang]||labels.en;let dlg=document.getElementById('guideImageDialog');if(!dlg){dlg=document.createElement('dialog');dlg.id='guideImageDialog';dlg.className='guide-image-dialog';dlg.innerHTML='<button type="button" class="guide-image-close">×</button><div class="guide-dialog-frame"><img alt=""><div class="guide-dialog-pins"></div></div><p></p><ol class="guide-annotations"></ol>';document.body.appendChild(dlg);dlg.querySelector('button').addEventListener('click',()=>dlg.close());dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close();});dlg.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();dlg.close();}},true);}dlg.querySelector('button').setAttribute('aria-label',l[6]);dlg.querySelector('img').src='guide-images/'+id+'.jpg?v=232';dlg.querySelector('img').alt=l[4];dlg.querySelector('p').textContent=l[4];const anno=annotations[id];dlg.querySelector('.guide-dialog-pins').innerHTML=anno.pos.map((p,i)=>'<span class="guide-pin" style="left:'+p[0]+'%;top:'+p[1]+'%">'+(i+1)+'</span>').join('');dlg.querySelector('ol').innerHTML=(anno[lang]||anno.en).map((n,i)=>'<li><span>'+(i+1)+'</span><p>'+escape(n)+'</p></li>').join('');dlg.setAttribute('aria-label',l[4]);if(!dlg.open)dlg.showModal();};
})();

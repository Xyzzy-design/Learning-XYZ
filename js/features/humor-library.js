'use strict';
// Keep rows in order. Saved favorites use category and row number.
// A leading * marks harder wordplay. Knock-knock rows start with the visitor.
const HumorLibrary = (() => {
  const jokes = [];
  function add(category, rows) {
    rows.trim().split('\n').forEach((row, i) => {
      const [question, answer] = row.replace(/^\*/, '').split('|');
      jokes.push({id: category + i, category, tricky: row.startsWith('*'), question, answer});
    });
  }
  add('Math', `
Why was six afraid of seven?|Because seven ate nine!
Why was the math book sad?|It had too many problems!
What did zero say to eight?|Nice belt!
*What is a math teacher’s favorite dessert?|A slice of pi!
*Why do plants love math?|They get to grow square roots!
*What do you call two best friends doing algebra?|Algebros!
Why did four stand on a chair?|To be a little higher than five!
Why did Max do multiplication on the floor?|The teacher said no tables!
What do numbers do at the beach?|Count waves!
*Why is the equal sign so fair?|It never thinks it’s greater or less than anyone else.
What did the triangle say to the square?|See you around the corner!
*Why did the two fours skip lunch?|Together they already ate!
What did one triangle say to the other?|Looking sharp!
*Why did the circle join so many clubs?|To be well rounded!
*What do you call a number that travels?|A roaming numeral!
*Why did the fraction win the talent show?|It could do the splits!
What did the calculator promise?|You can count on me!
*What do artists do in math class?|Draw conclusions!
*Which snakes are good at math?|Adders!
Why bring a ladder to math class?|To reach the high numbers!
What did ten say when it lost its zero?|I’m all alone!
What did the ones say on the school bus?|Save us a place!
What shape never gets stuck in a corner?|A circle. It doesn’t have any!
Why did the plus sign invite more friends?|The more, the merrier!
Why does a math book like porcupines?|They both have lots of points!
*What did the pencil say to the ruler?|You rule. I’ll draw the line.
What’s a pirate’s favorite shape?|An arrrrc!
What did the clock practice in math class?|Times tables!
What do you call a number that tells jokes?|A funny figure!
Why did the math teacher wear sunglasses?|The students were so bright!
*Why did the angle take a blanket?|It was only ten degrees!
*Why do parallel lines send letters?|They never meet!
*What did the triangle call its baby angle?|A cute angle!
What did three say to four at the door?|After you. Wait, that’s backwards!
Why did nine stand on its head?|To see how six lives!
What does a hungry math teacher eat at a picnic?|A square meal!
Why do even numbers love dancing?|They always have a partner!
*Why was the graph so honest?|It showed all the ups and downs.
Why did the minus sign leave the party?|It wanted to take a few friends away!
*Why did half a pizza join a band?|It wanted to play a whole note!
`);
  add('Computers', `
Why was the computer cold?|Someone left the windows open!
What do robots eat for snacks?|Microchips!
Why did the laptop sneeze?|It had a virus!
What did the mouse say to the screen?|We really click!
Why did the robot cross the road?|It was programmed to!
*Where do computers go dancing?|The disc-o!
Why did the keyboard need a holiday?|It wanted some space!
What key lets you run away?|Escape!
Why did the spider buy a laptop?|To build a website!
What do robots wear in the rain?|Rust-proof boots!
*Why did the computer go to the dentist?|It had a Bluetooth!
What do computers eat with milk?|Cookies!
How does a robot get strong?|It lifts heavy metal!
Why did the robot sleep under the desk?|It needed to recharge!
What is a computer’s favorite animal?|A mouse!
*Why did the programmer take a net to work?|To catch bugs!
What did the screen say at bedtime?|Time to dim the lights!
Why did the keyboard shout?|Its caps lock was stuck!
What do computer frogs say?|Reboot, reboot!
*Why did the phone need glasses?|It lost its contacts!
Where does a robot keep a sandwich?|In a lunch bot!
Why did the tablet go outside?|It wanted a better view of the cloud!
*What do you call a robot that takes the long way home?|A slow processor!
How do robots greet each other?|With a high Wi-Fi!
What kind of shoes do computers wear?|Boots!
*Why did the programmer bring a ladder?|To reach the next level of code!
Why was the printer hungry?|It kept asking for more paper!
*Why did the computer forget its homework?|It ran out of memory!
What did the little robot call its dad?|Data!
Why did the laptop join a choir?|It had great speakers!
*How does a computer go fishing?|With the internet!
What do robots do at a party?|The robot dance, of course!
Why did the computer take a nap?|It had too many tabs open!
*What did the programmer order for breakfast?|A bowl of loops!
Why did the robot bring a magnet to school?|To make some new metal friends!
`);
  add('Money', `
Why did the piggy bank sneeze?|It was stuffed with cents!
Where do fish keep their money?|In a river bank!
*Why did the penny go to school?|To get a little more cents!
What did the dollar say to the coin?|You look a little round today!
Why did the coin roll down the hill?|It was too tired to walk!
*Why did the banker carry an umbrella?|To save for a rainy day!
Why did the pirate buy a parrot on sale?|It was going cheep!
*Why did the cow start saving?|It wanted some moo-lah!
What did the piggy bank say at dinner?|Just a little change, please!
Why did the wallet go on a diet?|It was full of dough!
*How much does a skunk have to spend?|One scent!
Why did four quarters sit together?|They wanted to make a buck!
Why did the piggy bank wear a helmet?|It was afraid of cracking up!
*Why did the gardener bury a dollar?|To grow a money tree!
Where do snowmen save money?|In a snowbank!
*Why did the coin join the choir?|It had perfect cents of rhythm!
Why did the dollar take a bath?|It wanted to be a clean bill!
*How does a duck pay for lunch?|It puts it on its bill!
Why did the penny look in the mirror?|To see the other side!
What did the coin say on the trampoline?|Heads up!
*Why did the bank hire a musician?|To count the notes!
What do you call a piggy bank on wheels?|A rolling savings plan!
Why did the squirrel open a savings account?|To stash a few extra nuts!
*Why did the baker visit the bank?|To check on the rising dough!
What did the piggy bank say after a big deposit?|I’m feeling a little change inside!
`);
  add('Animals', `
What do you call a bear with no teeth?|A gummy bear!
What do cows read at breakfast?|The moos-paper!
Why did the chicken join a band?|It had drumsticks!
What do cats eat for breakfast?|Mice crispies!
What do dogs eat for breakfast?|Woofles!
What do sheep do on vacation?|Have a baa-be-cue!
*Why are fish so clever?|They spend all day in schools!
What do you call a sleeping bull?|A bulldozer!
Which animal is best at baseball?|A bat!
What do ducks put in their soup?|Quackers!
Why do flamingos stand on one leg?|If they lifted both, they’d fall over!
*What do you call an alligator in a vest?|An investigator!
How do bees get to school?|On the school buzz!
Why don’t elephants use computers?|They’re scared of the mouse!
What do you call a pig that knows karate?|A pork chop!
Why did the turtle cross the street?|To get to the shell station!
*Why are fish good musicians?|They know all their scales!
Where do rabbits eat lunch?|At the hop-in café!
How do you know a dog is a good drummer?|It never misses a beat with its tail!
What is a cat’s favorite color?|Purr-ple!
What do you call a dinosaur that snores?|A dino-snore!
Why did the frog take the bus?|Its car got toad!
What is a horse’s favorite sport?|Stable tennis!
Why do hummingbirds hum?|They forgot the words!
*How do otters talk to friends?|On their shell phones!
What do you call a cow on a trampoline?|A milkshake!
Why did the puppy sit in the shade?|It didn’t want to be a hot dog!
What does an owl say at a surprise party?|Who invited me?
What do you call a tiny elephant?|An ele-pint!
What is a bee’s favorite haircut?|A buzz cut!
*Why are leopards bad at hide-and-seek?|They’re always spotted!
What did one flea say to another?|Shall we walk or take the dog?
Why didn’t the crab share its lunch?|It was a little shellfish!
What do sharks eat with peanut butter?|Jellyfish!
What’s a snake’s favorite dance?|The twist!
What do you call a rabbit who tells jokes?|A funny bunny!
What’s a kangaroo’s favorite month?|Jump-uary!
*Why did the bird get a ticket?|It parked in a no-flying zone!
What does a kitten use to bake?|Whiskers!
Where do seals go to watch movies?|The dive-in theater!
How does a penguin build a house?|Igloos it together!
Why did the rooster study music?|To hit the high notes at sunrise!
What do frogs order at restaurants?|French flies!
Why do giraffes have long necks?|Their feet smell!
*What do you call a group of musical whales?|An orca-stra!
What game do kittens play at recess?|Catch the tail!
What did the snail say riding on a turtle?|Wheeeee!
Why did the panda bring a suitcase?|It was going on a bam-boo cruise!
*What kind of dog keeps perfect time?|A watchdog!
How many tickles make an octopus laugh?|Ten tickles!
`);
  add('School', `
Why did the student eat the homework?|The teacher said it was a piece of cake!
What did the pencil say after a long test?|I’m worn down!
Why did the book join the police?|To go undercover!
What’s a witch’s favorite subject?|Spelling!
Why did the backpack sit down?|It had a lot on its shoulders!
*What’s a snake’s favorite subject?|Hiss-tory!
What did the eraser say to the pencil?|Everyone makes mistakes. I’ve got you!
Why did the music teacher bring a ladder?|To reach the high notes!
What did the paper say to the scissors?|Cut it out!
Why did the glue win a friendship award?|It stuck by everyone!
*Why was the library so tall?|It had lots of stories!
What’s a pirate’s favorite class?|Arrrrt!
Why did the marker go to bed?|It was all dried out!
What did the student say to the clock?|Can you give me a second?
*Why did the teacher write on the window?|To make the lesson clear!
What kind of school does ice cream attend?|Sundae school!
What happened when the teacher wore a crown?|She ruled the classroom!
Why did the lunchbox go to music class?|It was packed with jam!
*What school supply is king of the desk?|The ruler!
Why did the teacher bring string to class?|To tie up loose ends!
What subject does a gardener teach?|Root words!
Why did the broom get good grades?|It swept every test!
What did the notebook say to the pen?|Write on!
Why did the scissors win the race?|They took a shortcut!
*Why was the dictionary so confident?|It knew exactly what it meant!
What’s the longest word in school?|Smiles. There’s a mile between the two S’s!
Why did the student bring a pillow to class?|For a little rest between periods!
What did the crayon say to its friend?|You brighten my day!
*Why was the geography book tired?|It carried the whole world!
Why was the broken pencil bad at debates?|It had no point!
What is a ghost’s favorite school supply?|A boo-k!
Why did the chalk hide?|It heard the board was getting wiped clean!
What’s a musician’s favorite part of a test?|Taking notes!
Why was the alphabet late for class?|It stopped for tea!
*Why did the teacher bring a fishing rod?|To catch the class’s attention!
`);
  add('Science', `
Why did the sun go to school?|To get brighter!
*Why can’t you trust atoms?|They make up everything!
How do astronauts throw a party?|They planet!
*Why did the astronaut bring a broom?|To sweep up the stardust!
What did one volcano say to another?|I lava you!
What did the big flower say to the little flower?|Hi, bud!
Why did the cloud wear pants?|To cover its thunderwear!
*Why was the moon hungry?|It hadn’t been full for weeks!
What do planets like to read?|Comet books!
Why did the magnet get invited to the party?|Everyone was drawn to it!
*Why was the ocean so polite?|It always waved!
What do you call a dinosaur with a huge vocabulary?|A thesaurus!
Why did the scientist put a ruler in bed?|To see how long she slept!
What do you call a snowman in summer?|A puddle!
*Why did the balloon feel lightheaded?|It was full of helium!
What kind of shorts do clouds wear?|Thunderpants!
Why did the tree visit the dentist?|It needed a root canal!
How does the solar system keep its pants up?|With an asteroid belt!
What did the soil say to the rain?|You’re growing on me!
*Why did the rock band study geology?|To learn the classics of rock!
What music do wind turbines like?|They’re big heavy metal fans!
What did Mars say to Saturn?|Give me a ring!
*Why did the scientist bring a flashlight to the lab?|To shed light on the problem!
What sort of hair does the ocean have?|Wavy!
Why was the battery so excited?|It was all charged up!
Which planet sings the loudest?|Neptune. It always carries a tune!
*Why did the mushroom get invited to every picnic?|It was a fun guy!
Why did the leaf go to the doctor?|It felt a little green!
What do rain clouds wear on their feet?|Water shoes!
*What’s a geologist’s favorite ice cream?|Rocky road!
`);
  add('Food', `
Why did the banana visit the doctor?|It wasn’t peeling well!
What cheese belongs to someone else?|Nacho cheese!
Why did the cookie go to bed?|It felt crummy!
What do you call a sad strawberry?|A blueberry!
Why did the tomato turn red?|It saw the salad dressing!
*What did the grape say when squeezed?|Nothing. It just let out a little whine!
Why did the egg hide?|It was a little chicken!
What does bread wear to bed?|Pa-jam-as!
What did the lettuce say at the starting line?|Lettuce begin!
Why did the orange stop rolling?|It ran out of juice!
*What did the impatient pepper say to the tomato?|Ketchup!
What do you call a fake noodle?|An impasta!
What fruit loves to go in pairs?|Pears!
What do you call a potato in a race car?|Fast food!
Why did the donut go to the dentist?|It needed a filling!
What’s a tortilla’s favorite music?|Wrap!
*Why did the corn get good grades?|It was all ears!
What does a lemon say when it answers the phone?|Yellow?
What did one plate say to the other?|Dinner’s on me!
Why was the ice cream invited to the newsroom?|It always had the scoop!
What kind of key opens a banana?|A monkey!
Why did the apple join the gym?|To strengthen its core!
*What did the bread say when it won a prize?|I’m on a roll!
What do you call a sleeping pizza?|A pi-z-z-z-a!
Why did the soup go to the gym?|To work on its mussels!
What do berries use to fix holes?|Strawberry patches!
*Why did the yogurt visit the museum?|For a little culture!
What’s a pickle’s favorite game?|Hide and dill seek!
Why did the pancake flip out?|It saw the spatula coming!
What did the cupcake say to the candle?|You light up my life!
`);
  add('Knock-knock', `
Lettuce|Lettuce in. It’s cold out here!
Boo|Don’t cry. It’s only a joke!
Olive|Olive you very much!
Tank|You’re welcome!
Cow says|No, a cow says moo!
Atch|Bless you!
Honeydew|Honeydew you know what time it is?
Ice cream|Ice cream every time I see a spider!
*Dwayne|Dwayne the bathtub. It’s overflowing!
Nobel|No bell, so I knocked!
Owls say|Yes, they do!
Canoe|Canoe come out and play?
Orange|Orange you glad I brought snacks?
*Annie|Annie body home?
Harry|Harry up. The bus is coming!
Wooden shoe|Wooden shoe like a cookie?
*Justin|Just in time for lunch!
Water|Water you doing in there?
Yoda-lay-hee|I didn’t know you could yodel!
*Alpaca|Alpaca the picnic if you bring the blanket!
Hatch|Sounds like you have a cold!
Donut|Donut forget your backpack!
*Figs|Figs the doorbell so I can stop knocking!
Peas|Peas open the door!
Snow|Snow use waiting. Let’s go sledding!
`);
  add('Silly', `
Why did the bicycle fall over?|It was two tired!
What kind of tree fits in your hand?|A palm tree!
Why did the teddy bear skip dessert?|It was stuffed!
What did one wall say to the other?|Meet you at the corner!
What do you call a boomerang that won’t come back?|A stick!
Why did the golfer wear two pairs of pants?|In case of a hole in one!
*Why did the clock get in trouble?|It kept tocking in class!
What has four wheels and flies?|A garbage truck!
Why couldn’t the skeleton dance?|It had no body to dance with!
What did the hat say to the scarf?|You hang around. I’ll go on ahead!
Why was the broom late?|It overswept!
*Why is a bad joke like a broken drum?|You just can’t beat it!
What game do tornadoes play?|Twister!
Why did the lamp get a prize?|It had a bright idea!
What did the traffic light say to the car?|Don’t look. I’m changing!
Why did the shoe go to school?|To learn to tie itself!
*Why did the calendar look nervous?|Its days were numbered!
What do you call a train carrying bubble gum?|A chew-chew train!
Why did the pillow cross the road?|To get to the cooler side!
What’s a pirate’s favorite kind of sock?|An arrrgyle sock!
What did the left eye say to the right eye?|Between us, something smells!
Why did the balloon cross the road?|It got carried away!
*Why did the invisible kid turn down the party invitation?|He couldn’t see himself going!
What do you call a pile of kittens?|A meow-tain!
What did the zero say to the letter O?|Are we cousins?
Why do ghosts ride elevators?|To lift their spirits!
What kind of room has no doors or windows?|A mushroom!
*Why did the belt get arrested?|It held up a pair of pants!
Why did the drum take a nap?|It was beat!
What did one sock say to the other in the dryer?|See you on the other side. Maybe!
`);
  // Question | hint | answer | two distractors
  const riddles = `
What has hands but cannot clap?|Look at the time.|Clock|Gloves|Piano
What gets wetter as it dries you?|Look beside the bathtub.|Towel|Soap|Mirror
What has teeth but never bites and smooths your hair?|It fits in a pocket.|Comb|Shark|Zipper
What has a neck and a cap but no head?|You can fill it.|Bottle|Shirt|Hat
What goes up every birthday but never comes down?|Count the candles.|Age|Balloon|Sun
What has one eye and pulls thread?|Look in a sewing box.|Needle|Storm|Button
What has cities and roads but no cars or people of its own?|You can fold it.|Map|School|Town
What has keys and pedals but opens no locks?|Play a tune.|Piano|Bicycle|Computer
What has a thumb and four fingers but no bones?|Wear it in winter.|Glove|Foot|Sock
What can fill a room without taking up floor space and makes shadows?|Flip a switch.|Light|Carpet|Music
What breaks as soon as you speak?|Listen in a quiet room.|Silence|Glass|Echo
What repeats your words in a canyon?|Try shouting hello.|Echo|Shadow|Cloud
What grows bigger the more soil you take away?|Use a shovel.|Hole|Mountain|Plant
What has a spine and pages but no bones?|Visit a library.|Book|Pencil|Fish
What starts with T, ends with T and holds tea?|It has a spout.|Teapot|Tent|Toast
Which month has 28 days or more?|Check every page of a calendar.|Every month|Only February|Only June
I am odd. Take away my first letter and I become even. Which number am I?|Spell each number.|Seven|Five|Nine
What is next after two, four, eight, sixteen?|Double each number.|32|18|24
Which weighs more, a pound of feathers or a pound of rocks?|Check the units.|They weigh the same|Feathers|Rocks
I have three corners and three straight sides. What am I?|Count the points.|Triangle|Cube|Square
What has six square faces and no eyes?|Think of a building block.|Cube|Circle|Cone
Two ducks are in front of a duck and two are behind a duck. What is the fewest ducks in a row?|One duck can be in both pairs.|Three|Four|Five
You take two apples from a bowl of five. How many did you take?|Count what is in your hands.|Two|Three|Five
What travels around the world while stuck to the corner of an envelope?|You buy it at a post office.|Stamp|Suitcase|Plane
What follows you on sunny walks but disappears in the dark?|Look down.|Shadow|Footprint|Shoe
What has rings and orbits the Sun, but wears no jewelry?|Its rings are made of ice and rock.|Saturn|Earth|Moon
What falls from clouds and makes puddles on a warm day?|Take an umbrella.|Rain|Sunshine|Wind
What has a head and a tail and fits in a wallet?|You can flip it.|Coin|Kite|Snake
I am worth ten cents in the US but smaller than a penny. What am I?|Ten of me make a dollar.|Dime|Nickel|Quarter
What has a space bar and letters but serves no drinks?|Use it to type.|Keyboard|Menu|Fridge
`.trim().split('\n').map((line,i) => {
    const [question,hint,answer,...others] = line.split('|');
    return {id:'r'+i,question,hint,answer,others};
  });
  return {jokes,riddles};
})();

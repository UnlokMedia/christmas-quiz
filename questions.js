/*
  THE BIG FAT QUIZ 2026: the questions
  ====================================
  This file is public (it's part of the website). Keep anything secret in
  ../src/secret.json instead. After editing, run  node src/build.mjs  from the
  quiz folder, then refresh the page.

  Every question is multiple choice, so the quiz can mark itself:

    { q: "Question text?", options: ["One", "Two", "Three", "Four"], a: "Two", note: "Optional fact shown after answering" },

  "a" must match one of the options exactly. Options are shown in the order written.
  Keep the commas between questions, and keep text inside "double quotes".
*/

window.QUIZ = {
  showName: "The Big Fat Quiz 2026",
  showNameCy: "Y Cwis Mawr Tew",
  special: "Christmas edition",
  specialCy: "Rhifyn Nadolig",
  boardHead: "Quiz night 2026",
  boardHeadCy: "Test copy · not final",
  flap: "TEST RUN NO. 1",                 // flaps up on the title board (22 letters max)
  welcome: "I'm making this for a quiz night with friends, and you're the first to play it. Some questions aren't final yet, so let me know if anything's broken or confusing. No spoilers!",

  rounds: [
    /* ───────────────────────── ROUND 1 ───────────────────────── */
    {
      title: "The Year in Headlines",
      short: "Headlines",
      subtitle: "The big stories of 2026",
      rules: "Six questions, one point each. This service will be calling at every headline.",
      questions: [
        {
          q: "In April, Artemis II flew four astronauts around the Moon, further from Earth than any humans before them. Three were American. Where was the fourth from?",
          options: ["Japan", "Canada", "United Kingdom", "Germany"],
          a: "Canada",
          note: "Jeremy Hansen of the Canadian Space Agency, alongside Reid Wiseman, Victor Glover and Christina Koch."
        },
        {
          q: "After May's Senedd election, who became First Minister of Wales?",
          options: ["Eluned Morgan", "Rhun ap Iorwerth", "Vaughan Gething", "Andrew RT Davies"],
          a: "Rhun ap Iorwerth",
          note: "Plaid Cymru became the largest party, with 43 of the 96 seats."
        },
        {
          q: "Which country won the Eurovision Song Contest in Vienna, for the very first time?",
          options: ["Romania", "Israel", "Bulgaria", "United Kingdom"],
          a: "Bulgaria",
          note: "DARA, with 'Bangaranga'."
        },
        {
          q: "The 2026 Winter Olympics were shared between two Italian venues. Milan and…?",
          options: ["Turin", "Cortina d'Ampezzo", "Bormio", "Lake Como"],
          a: "Cortina d'Ampezzo"
        },
        {
          q: "Collins Dictionary picked its Word of the Year for 2026. Was it…",
          options: ["Mogging", "Carspreading", "Friendslop", "Ghost job"],
          a: "Mogging",
          note: "Also shortlisted: 'carspreading', for cars getting too big for parking spaces. Anyone who's tried to park at the supermarket could have told them that."
        },
        {
          q: "On 4 July 2026 the United States celebrated a big birthday. Which one?",
          options: ["Its 200th", "Its 225th", "Its 250th", "Its 300th"],
          a: "Its 250th",
          note: "250 years since the Declaration of Independence in 1776."
        }
      ]
    },

    /* ───────────────────────── ROUND 2 ───────────────────────── */
    {
      title: "A Sporting Year",
      short: "Sport",
      subtitle: "Trophies, titles and tears",
      rules: "Five questions, one point each. No extra time.",
      questions: [
        {
          q: "Who won the 2026 FIFA World Cup final in New Jersey?",
          options: ["Argentina", "France", "Spain", "England"],
          a: "Spain",
          note: "1–0 against Argentina after extra time. Ferran Torres scored in the 106th minute."
        },
        {
          q: "Which player won the World Cup Golden Boot, with 10 goals?",
          options: ["Harry Kane", "Kylian Mbappé", "Lionel Messi", "Erling Haaland"],
          a: "Kylian Mbappé"
        },
        {
          q: "Who won the men's singles at Wimbledon, keeping hold of his title?",
          options: ["Carlos Alcaraz", "Novak Djokovic", "Jannik Sinner", "Alexander Zverev"],
          a: "Jannik Sinner",
          note: "He beat Alexander Zverev in four sets in the final."
        },
        {
          q: "Who won the 2026 Six Nations, with a last-minute penalty on the final day?",
          options: ["Ireland", "France", "Scotland", "England"],
          a: "France",
          note: "48–46 against England in Paris. Wales… finished sixth. Let's move on."
        },
        {
          q: "Which city hosted the 2026 Commonwealth Games?",
          options: ["Birmingham", "Cardiff", "Glasgow", "Manchester"],
          a: "Glasgow"
        }
      ]
    },

    /* ───────────────────────── ROUND 3 ───────────────────────── */
    {
      title: "Screen and Sound",
      short: "Screen",
      subtitle: "Telly, films and the charts",
      rules: "Six questions, one point each. No skipping the adverts.",
      questions: [
        {
          q: "Which film won Best Picture at the Oscars in March?",
          options: ["Sinners", "Hamnet", "One Battle After Another", "Frankenstein"],
          a: "One Battle After Another",
          note: "Sinners had a record 16 nominations, but Paul Thomas Anderson's film took the big one."
        },
        {
          q: "The BRITs left London for the first time, to Manchester. Who won Album of the Year?",
          options: ["Sam Fender", "Olivia Dean", "Lily Allen", "Wolf Alice"],
          a: "Olivia Dean",
          note: "For 'The Art of Loving'. She took home four awards on the night."
        },
        {
          q: "Sam Fender and Olivia Dean's 'Rein Me In' became the longest-running UK Number 1 ever. Whose 73-year-old record did it break?",
          options: ["Bryan Adams", "Wet Wet Wet", "Frankie Laine", "Elvis Presley"],
          a: "Frankie Laine",
          note: "'I Believe' managed 18 weeks at Number 1 in 1953."
        },
        {
          q: "The Traitors on BBC One ended in January with a first. What was it?",
          options: ["Two Traitors won together", "Nobody won the money", "A Faithful won alone", "Claudia lost a scarf"],
          a: "Two Traitors won together",
          note: "Rachel and Stephen split the prize pot. Claudia called them Bonnie and Clyde."
        },
        {
          q: "Who was crowned King of the Jungle on I'm a Celebrity in December?",
          options: ["Leigh Francis", "Wayne Rooney", "Chloe Burrows"],
          a: "Wayne Rooney"
        },
        {
          q: "Why was there no Glastonbury Festival in June?",
          options: ["Flooding at Worthy Farm", "A fallow year to rest the land", "Ticket website problems", "It moved to Wales for a year"],
          a: "A fallow year to rest the land",
          note: "They take a year off every so often. This time the farm is planting 30,000 trees instead."
        }
      ]
    },

    /* ───────────────────────── ROUND 4 ───────────────────────── */
    {
      title: "Lost Property",
      short: "Oddments",
      subtitle: "Odds, ends and anniversaries",
      rules: "Five questions, one point each. Please collect your belongings.",
      questions: [
        {
          q: "April 2026 marked 100 years since the birth of which royal?",
          options: ["King George VI", "Queen Elizabeth II", "Prince Philip", "Princess Margaret"],
          a: "Queen Elizabeth II",
          note: "Born 21 April 1926, in Mayfair."
        },
        {
          q: "Which much-loved bear's first book turned 100 in October?",
          options: ["Paddington", "Rupert", "Winnie-the-Pooh", "Sooty"],
          a: "Winnie-the-Pooh",
          note: "A. A. Milne's book came out in October 1926. Rupert is older (1920); Paddington arrived in 1958."
        },
        {
          q: "England's 1966 World Cup win turned 60 this summer. Who scored a hat-trick in the final?",
          options: ["Bobby Charlton", "Geoff Hurst", "Martin Peters", "Roger Hunt"],
          a: "Geoff Hurst"
        },
        {
          q: "In Goldfinger (1964), which car came with an ejector seat?",
          options: ["Jaguar E-Type", "Aston Martin DB5", "Bentley Mark IV", "Lotus Esprit"],
          a: "Aston Martin DB5",
          note: "The Lotus Esprit came later, and went underwater, in The Spy Who Loved Me (1977)."
        },
        {
          q: "In 1938, which locomotive set the world speed record for steam, at 126 mph?",
          options: ["Flying Scotsman", "Mallard", "City of Truro", "Rocket"],
          a: "Mallard",
          note: "The record still stands."
        }
      ]
    },

    /* ───────────────────────── ROUND 5 ─────────────────────────
       The Welsh round. Its words and the last board can be swapped
       for a private version: see ../src/secret.json. */
    {
      title: "The Welsh Round",
      short: "Cymraeg",
      subtitle: "Every answer is a Welsh word",
      rules: "Every answer is a Welsh word. One point each. Keep your tickets: you'll need them at the end of the line.",
      tray: "Tickets collected",
      welsh: true,
      questions: [
        { q: "Plygain is a Welsh tradition of carol singing in the small hours. On which day is it sung?", options: ["Nadolig", "Pasg", "Calan", "Gŵyl Dewi"], a: "Nadolig", en: "Christmas", note: "Pasg is Easter, Calan is New Year's Day and Gŵyl Dewi is St David's Day." },
        { q: "Snowdon's Welsh name, Yr Wyddfa, has nothing to do with snow. What is the Welsh word for snow?", options: ["Glaw", "Eira", "Niwl", "Rhew"], a: "Eira", en: "snow", note: "Glaw is rain, niwl is mist and rhew is frost." },
        { q: "The Ffestiniog Railway in Gwynedd runs steam trains. Which Welsh word for train is on its signs?", options: ["Bws", "Tacsi", "Trên", "Awyren"], a: "Trên", en: "train" },
        { q: "Complete the Welsh for Merry Christmas: \"Nadolig ___\"", options: ["Llawen", "Hapus", "Mawr", "Da"], a: "Llawen", en: "merry" },
        { q: "In Welsh, December is Rhagfyr. What is the Welsh word for a whole year?", options: ["Wythnos", "Mis", "Blwyddyn", "Diwrnod"], a: "Blwyddyn", en: "year", note: "Wythnos is a week, mis a month and diwrnod a day." },
        { q: "Newport's Welsh name, Casnewydd, means \"new castle\". Which Welsh word for new is hiding in it?", options: ["Hen", "Newydd", "Mawr", "Bach"], a: "Newydd", en: "new", note: "Hen is old, mawr is big and bach is small." },
        { q: "Which Welsh word means a cuddle, and also the cosy cupboard under the stairs?", options: ["Hiraeth", "Cariad", "Cwtch", "Hwyl"], a: "Cwtch", en: "cuddle" }
      ]
    }
  ],

  // The last screen: a departure board for the next service
  ending: {
    head: "Next service",
    headCy: "Gwasanaeth nesaf",
    lines: ["NADOLIG LLAWEN", "A BLWYDDYN", "NEWYDD DDA"],
    foot: "Thanks for testing! If anything looks wrong, let Andy know before quiz night."
  }
};

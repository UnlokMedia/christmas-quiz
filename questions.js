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
        { q: "In April, Artemis II flew four astronauts around the Moon, further from Earth than any humans before them. Three were American. Where was the fourth from?", options: ["Japan","Canada","United Kingdom","Germany"], a: "Canada", note: "Jeremy Hansen of the Canadian Space Agency, alongside Reid Wiseman, Victor Glover and Christina Koch." },
        { q: "After May's Senedd election, who became First Minister of Wales?", options: ["Eluned Morgan","Rhun ap Iorwerth","Vaughan Gething","Andrew RT Davies"], a: "Rhun ap Iorwerth", note: "Plaid Cymru became the largest party, with 43 of the 96 seats." },
        { q: "Which country won the Eurovision Song Contest in Vienna, for the very first time?", options: ["Romania","Israel","Bulgaria","United Kingdom"], a: "Bulgaria", note: "DARA, with 'Bangaranga'." },
        { q: "April 2026 marked 100 years since the birth of which royal?", options: ["King George VI","Queen Elizabeth II","Prince Philip","Princess Margaret"], a: "Queen Elizabeth II", note: "Born 21 April 1926, in Mayfair." },
        { q: "Collins Dictionary picked its Word of the Year for 2026. Was it…", options: ["Mogging","Carspreading","Friendslop","Ghost job"], a: "Mogging", note: "Also shortlisted: 'carspreading', for cars getting too big for parking spaces. Anyone who's tried to park at the supermarket could have told them that." },
        { q: "On 4 July 2026 the United States celebrated a big birthday. Which one?", options: ["Its 200th","Its 225th","Its 250th","Its 300th"], a: "Its 250th", note: "250 years since the Declaration of Independence in 1776." }
      ]
    },

    /* ───────────────────────── ROUND 2 ───────────────────────── */
    {
      title: "Sport, Screen and Sound",
      short: "Sport & TV",
      subtitle: "Trophies, telly and the charts",
      rules: "Six questions, one point each. No extra time, no skipping the adverts.",
      questions: [
        { q: "Who won the 2026 FIFA World Cup final in New Jersey?", options: ["Argentina","France","Spain","England"], a: "Spain", note: "1–0 against Argentina after extra time. Ferran Torres scored in the 106th minute." },
        { q: "Which film won Best Picture at the Oscars in March?", options: ["Sinners","Hamnet","One Battle After Another","Frankenstein"], a: "One Battle After Another", note: "Sinners had a record 16 nominations, but Paul Thomas Anderson's film took the big one." },
        { q: "Who won the 2026 Six Nations, with a last-minute penalty on the final day?", options: ["Ireland","France","Scotland","England"], a: "France", note: "48–46 against England in Paris. Wales… finished sixth. Let's move on." },
        { q: "The Traitors on BBC One ended in January with a first. What was it?", options: ["Two Traitors won together","Nobody won the money","A Faithful won alone","Claudia lost a scarf"], a: "Two Traitors won together", note: "Rachel and Stephen split the prize pot. Claudia called them Bonnie and Clyde." },
        { q: "Sam Fender and Olivia Dean's 'Rein Me In' became the longest-running UK Number 1 ever. Whose 73-year-old record did it break?", options: ["Bryan Adams","Wet Wet Wet","Frankie Laine","Elvis Presley"], a: "Frankie Laine", note: "'I Believe' managed 18 weeks at Number 1 in 1953." },
        { q: "Who was crowned King of the Jungle on I'm a Celebrity in December?", options: ["Leigh Francis","Wayne Rooney","Chloe Burrows"], a: "Wayne Rooney" }
      ]
    },

    /* ───────────────────────── ROUND 3 ─────────────────────────
       The Welsh round. Its questions and the ending can be swapped
       for a private version: see ../src/secret.json. */
    {
      title: "The Welsh Round",
      short: "Cymraeg",
      subtitle: "Every answer is a Welsh word",
      rules: "Every right answer earns a golden ticket. Keep them safe: you'll need them at the end of the line.",
      tray: "Golden tickets",
      welsh: true,
      questions: [
        { q: "In Welsh, December is Rhagfyr. What is the Welsh word for a whole year?", options: ["Wythnos","Mis","Blwyddyn","Diwrnod"], a: "Blwyddyn", en: "year", note: "Wythnos is a week, mis a month and diwrnod a day." },
        { q: "\"Bara menyn\" is bread and butter. Which little Welsh word means 'and'?", options: ["O","A","I","Y"], a: "A", en: "and", note: "O is from, i is to and y is the." },
        { q: "Plygain is a Welsh tradition of carol singing in the small hours. On which day is it sung?", options: ["Nadolig","Pasg","Calan","Gŵyl Dewi"], a: "Nadolig", en: "Christmas", note: "Pasg is Easter, Calan is New Year's Day and Gŵyl Dewi is St David's Day." },
        { q: "\"Nos da\" means good night. In some phrases da softens. Which of these also means 'good'?", options: ["Drwg","Dda","Hen","Bach"], a: "Dda", en: "good", note: "Drwg is bad, hen is old and bach is small." },
        { q: "Newport's Welsh name, Casnewydd, means \"new castle\". Which Welsh word for new is hiding in it?", options: ["Hen","Newydd","Mawr","Bach"], a: "Newydd", en: "new", note: "Hen is old, mawr is big and bach is small." },
        { q: "Last one. What does this Welsh word mean?", word: "Llawen", options: ["Lonely","Merry","Lemon","Sleepy"], a: "Merry", en: "merry", note: "As in Nadolig Llawen: Merry Christmas." }
      ]
    }
  ],

  ending: {
    head: "Next service",
    headCy: "Gwasanaeth nesaf",
    lines: ["NADOLIG LLAWEN", "A BLWYDDYN", "NEWYDD DDA"],
    foot: "Thanks for testing! If anything looks wrong, let Andy know before quiz night."
  }
};

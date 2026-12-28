// Real answers from my Formula 1 chatbot, saved word for word on 28 December 2026.
// "found" is every passage its search returned. The numbers in an answer point into that list.
const ANSWERS = [
  {
    ask: "Who won the 2026 Australian Grand Prix, and who else was on the podium?",
    answer: "**George Russell** won the 2026 Australian Grand Prix driving for Mercedes [1].\n\nJoining him on the podium were:\n* **P2:** Andrea Kimi Antonelli (Mercedes) [1]\n* **P3:** Charles Leclerc (Ferrari) [1]",
    found: [
      ["2026 Australian Grand Prix (Round 1)", "https://en.wikipedia.org/wiki/2026_Australian_Grand_Prix"],
      ["2025 Australian Grand Prix (Round 1)", "https://en.wikipedia.org/wiki/2025_Australian_Grand_Prix"],
      ["2026 Austrian Grand Prix (Round 8)", "https://en.wikipedia.org/wiki/2026_Austrian_Grand_Prix"],
      ["2026 Formula One World Championship: Opening rounds", "https://en.wikipedia.org/wiki/2026_Formula_One_World_Championship"],
      ["2026 Monaco Grand Prix (Round 6)", "https://en.wikipedia.org/wiki/2026_Monaco_Grand_Prix"],
      ["2026 Japanese Grand Prix (Round 3)", "https://en.wikipedia.org/wiki/2026_Japanese_Grand_Prix"],
      ["2026 Chinese Grand Prix (Round 2)", "https://en.wikipedia.org/wiki/2026_Chinese_Grand_Prix"],
    ],
  },
  {
    ask: "In two sentences, what replaced DRS in 2026?",
    answer: "The drag reduction system (DRS) was removed from Formula One for the 2026 season and replaced with an \"active aerodynamics\" system featuring moveable front and rear wing elements [1, 3]. It was also paired with an \"overtake mode\" (initially called manual override mode), which allows drivers to use extra stored energy when within one second of the car ahead [3].",
    found: [
      ["Drag reduction system", "https://en.wikipedia.org/wiki/Drag_reduction_system"],
      ["Drag reduction system: Functional description", "https://en.wikipedia.org/wiki/Drag_reduction_system"],
      ["2026 Formula One World Championship: Car size and aerodynamics", "https://en.wikipedia.org/wiki/2026_Formula_One_World_Championship"],
      ["2026 Formula One World Championship: Team changes", "https://en.wikipedia.org/wiki/2026_Formula_One_World_Championship"],
    ],
  },
  {
    ask: "In two sentences, why is Monza called the Temple of Speed?",
    answer: "Monza is known as the \"Temple of Speed\" due to its long straights and high-speed corners [1]. It is currently the fastest track on the Formula One calendar, featuring a largely unaltered design where cars spend nearly 80% of the lap at full throttle [2].",
    found: [
      ["Monza Circuit", "https://en.wikipedia.org/wiki/Monza_Circuit"],
      ["Monza Circuit: A lap of the circuit in a Formula One car", "https://en.wikipedia.org/wiki/Monza_Circuit"],
      ["Circuit de Monaco: Characteristics", "https://en.wikipedia.org/wiki/Circuit_de_Monaco"],
      ["Circuit de Monaco: Mechanical adaptations", "https://en.wikipedia.org/wiki/Circuit_de_Monaco"],
    ],
  },
  {
    ask: "Give me a good sourdough recipe",
    answer: "I am F1GPT, an assistant specializing in Formula One! I don't have any retrieved material on baking sourdough, and my systems are strictly tuned to the racetrack.\n\nIf you're looking for fuel of a different kind, I can tell you about the high-energy diets of F1 drivers, but for a sourdough recipe, you'll need to consult a baking expert or cookbook!",
    found: [
    ],
  },
];

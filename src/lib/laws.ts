/**
 * Laws of the Game, Wise SFL edition (8-a-side).
 * Source: the league's "Laws of the Game" referee presentation by Osama Majdalawieh.
 * Wording is lightly tidied; the substance is unchanged. Where the league's own tournament
 * handbook says something different, a `league` note is shown and the handbook wins.
 */

export type LawBlock =
  | { kind: "text"; text: string }
  | { kind: "list"; title?: string; items: string[]; ordered?: boolean }
  | { kind: "card"; tone: "yellow" | "red"; title: string; items: string[] }
  | { kind: "sanction"; items: string[] }
  | { kind: "league"; text: string };

export type Law = {
  n: number;
  slug: string;
  title: string;
  /** One-line summary shown in gold, and in the referee's quick view. */
  short: string;
  blocks: LawBlock[];
};

export const LAWS_AUTHOR = "Osama Majdalawieh";

export const DEFINITIONS = [
  { term: "Infringement / sanction", text: "Breaking the law, and what the referee gives for it." },
  { term: "Caution", text: "A warning: either spoken, or a yellow card." },
];

export const LAWS: Law[] = [
  {
    n: 1,
    slug: "field-of-play",
    title: "The field of play",
    short: "About 60 × 30 m. Penalty area 18 m wide and 10 m deep, penalty spot at 9 m.",
    blocks: [
      {
        kind: "list",
        items: [
          "Field size: the recommended dimensions are 60 m by 30 m.",
          "Penalty area: 18 m wide, reaching 10 m into the field of play (180 m²).",
          "Penalty spot: in line with the centre of each goal line, 9 m out.",
          "Corner arcs: a quarter circle with a radius of 1 m.",
        ],
      },
    ],
  },
  {
    n: 2,
    slug: "the-ball",
    title: "The ball",
    short: "Size 5 (size 4 for U-12 and U-13). Only the referee can change it.",
    blocks: [
      {
        kind: "list",
        items: [
          "Under-12 and Under-13 competitions use a size 4 ball. Everyone else plays with a size 5.",
          "The referee decides whether the ball is fit for play. It is not changed during the game unless the referee allows it.",
        ],
      },
    ],
  },
  {
    n: 3,
    slug: "number-of-players",
    title: "Number of players",
    short: "8 v 8 including the goalkeeper. Fewer than 6: the game can't start or continue. Unlimited flying subs.",
    blocks: [
      { kind: "text", text: "Each team has eight players, one of whom is the goalkeeper. A game will not start or continue if a team has fewer than six players." },
      {
        kind: "list",
        title: "Substitutions",
        items: [
          "Substitutions are unlimited. They can be “flying” (while the ball is in play) or made during a stoppage.",
          "Flying substitutions happen on the sideline, between the team bench and the centre line, within 3 m (10 ft) of the centre line.",
          "The substitute may not enter until the player coming off is within 1 m (“handshake distance”) of the substitution area. Neither of them may interfere with play while both are on the field.",
          "The substitution is complete when the substitute enters the field. From that moment the substitute is a player and the player who came off is not.",
          "Any player may swap places with the goalkeeper, as long as the referee is told first and the change is made during a stoppage.",
        ],
      },
    ],
  },
  {
    n: 4,
    slug: "equipment",
    title: "Equipment",
    short: "Numbered shirts, shorts, socks over shin pads, proper footwear. No jewellery. Keeper in a different colour.",
    blocks: [
      {
        kind: "list",
        items: [
          "The usual kit is a shirt (long or short sleeves), shorts, socks, shin pads and footwear. Footwear is mandatory; the venue decides what type is allowed.",
          "Shin pads must be covered by socks.",
          "Shirts are numbered, and no two players on a team share a number.",
          "Team colours must not clash with each other or with the referee.",
          "The goalkeeper wears a different colour from the other players and the referee, and may wear long pants for protection.",
          "Nothing the referee judges dangerous may be worn or used. A player who won't remove dangerous equipment or jewellery when told does not take part in the match.",
        ],
      },
      {
        kind: "sanction",
        items: [
          "Play is not stopped straight away. The referee sends the player off the field to fix their equipment at the next stoppage, unless it has been fixed by then.",
          "The player must report to the referee before coming back, and may only re-enter once the referee has checked the equipment and given permission.",
        ],
      },
      { kind: "league", text: "Shin pads are mandatory for everyone, goalkeepers wear gloves, and the whole team plays in matching jerseys. A team can forfeit if a player takes the field without the uniform." },
    ],
  },
  {
    n: 5,
    slug: "the-referee",
    title: "The referee",
    short: "One referee runs the game. Their authority starts when they step on the field, and covers stoppages too.",
    blocks: [
      {
        kind: "list",
        items: [
          "A referee is appointed to officiate at each game and direct play on the field.",
          "The referee's authority begins as soon as they enter the field of play. They can penalize offences committed while the ball is in play, out of play, or while play is stopped.",
          "The referee's powers and duties are those set out in Law 5 of the FIFA Laws of the Game.",
        ],
      },
      { kind: "league", text: "Referee decisions are final. Only the captain may speak to the referee, calmly and without arguing; other players who approach the referee can be warned or carded." },
    ],
  },
  {
    n: 6,
    slug: "assistant-referees",
    title: "Assistant referees",
    short: "Not used. There are no assistant referees in this format.",
    blocks: [{ kind: "text", text: "This law does not apply: there are no assistant referees." }],
  },
  {
    n: 7,
    slug: "length-of-the-game",
    title: "Length of the game",
    short: "Two 25-minute halves with a break of up to 5 minutes. Time is added to take a penalty.",
    blocks: [
      {
        kind: "list",
        items: [
          "A game lasts 50 minutes: two equal halves of 25 minutes.",
          "A half is extended so that a penalty kick can be taken, even if time is up.",
          "Half-time lasts no more than five minutes.",
        ],
      },
      { kind: "league", text: "The final lasts one hour." },
    ],
  },
  {
    n: 8,
    slug: "start-and-restart",
    title: "The start and restart of play",
    short: "Coin toss, then kick-off. Opponents 3 m away. You can't score straight from a kick-off.",
    blocks: [
      { kind: "text", text: "A coin is tossed. The team that wins chooses which goal to attack in the first half and takes the kick-off in the second half; the other team kicks off the game. The teams change ends at half-time." },
      {
        kind: "list",
        title: "There is a kick-off",
        items: ["at the start of the game;", "after a goal;", "at the start of the second half;", "at the start of each period of extra time, if there is any."],
      },
      {
        kind: "list",
        title: "How to take it",
        items: [
          "After the referee's signal, the ball is kicked from the centre of the field while stationary. It can go in any direction: forwards, sideways or backwards.",
          "Every player except the kicker stays in their own half. Opponents stay at least 3 m (10 ft) from the ball until it is kicked.",
          "The ball is in play once it is kicked and moves. The kicker may not touch it again until another player has.",
          "A goal cannot be scored directly from a kick-off.",
        ],
      },
    ],
  },
  {
    n: 9,
    slug: "ball-in-and-out",
    title: "The ball in and out of play",
    short: "Out when it fully crosses a line or the referee stops play. Off the post or the referee, it's still in.",
    blocks: [
      {
        kind: "list",
        title: "The ball is out of play when",
        items: [
          "the whole ball has crossed a sideline or goal line, on the ground or in the air;",
          "the referee has stopped the game;",
          "it hits the ceiling or anything hanging from it (indoor venues). Restart: an indirect free kick to the team that didn't touch it last, taken below where it hit.",
        ],
      },
      {
        kind: "list",
        title: "It stays in play at all other times, including when",
        items: [
          "it bounces off a goalpost or crossbar;",
          "it hits the referee on the field;",
          "there may have been an offence, until the referee decides (for example, when playing advantage).",
        ],
      },
    ],
  },
  {
    n: 10,
    slug: "scoring",
    title: "Methods of scoring",
    short: "The whole ball over the line, between the posts and under the bar. Not thrown or handled by the attacker.",
    blocks: [
      {
        kind: "list",
        items: [
          "A goal is scored when the whole ball crosses the goal line between the posts and under the crossbar, as long as an attacker didn't throw, carry or deliberately play it with a hand or arm.",
          "The team with more goals wins. Level scores, including 0–0, are a draw.",
          "Competition rules can decide drawn games with extra time, penalties or another method.",
        ],
      },
      { kind: "league", text: "Group games can end in a draw. Knockout games level at full time go to a penalty shoot-out." },
    ],
  },
  {
    n: 11,
    slug: "offside",
    title: "Offside",
    short: "There is no offside.",
    blocks: [{ kind: "text", text: "There is no offside in this format." }],
  },
  {
    n: 12,
    slug: "fouls-and-misconduct",
    title: "Fouls and misconduct",
    short: "Fouls give an indirect free kick. No slide tackles. Yellow for dissent and delays; red for violence, spitting, abuse or two yellows.",
    blocks: [
      {
        kind: "list",
        title: "Fouls: an indirect free kick to the other team, from where it happened",
        ordered: true,
        items: [
          "Kicks or tries to kick an opponent.",
          "Trips or tries to trip an opponent.",
          "Jumps at an opponent.",
          "Charges an opponent, including forcing them into the boards.",
          "Strikes or tries to strike an opponent.",
          "Pushes an opponent.",
          "Tackles or challenges an opponent.",
          "Impedes an opponent with contact.",
          "Spits at an opponent.",
          "Holds an opponent.",
          "Deliberately handles the ball: carries, strikes or propels it with a hand or arm (not the goalkeeper inside their own penalty area).",
          "Slide tackles or tries to. Sliding without trying to reach an opponent is not a slide tackle, and a goalkeeper may slide inside their area to play the ball if it isn't dangerous or reckless.",
          "Plays in a way the referee considers dangerous.",
          "Charges fairly with the shoulder when the ball isn't within playing distance and neither player is trying to play it.",
          "When not playing the ball, blocks an opponent's path: runs between them and the ball, or uses the body as an obstacle.",
          "Moves with the goalkeeper while they hold the ball, to stop them releasing it.",
          "During a flying substitution, enters the field before the player coming off is within 1 m of the line.",
        ],
      },
      { kind: "text", text: "Kicking, tripping, jumping, charging, striking, pushing, tackling, impeding, spitting and holding are fouls when done carelessly, recklessly or with disproportionate force." },
      {
        kind: "list",
        title: "Goalkeeper offences inside their own penalty area (indirect free kick)",
        items: [
          "Holds the ball in their hands for more than six seconds before releasing it.",
          "Handles the ball again after releasing it, before another player has touched it.",
          "Handles the ball after a team-mate deliberately kicks it to them.",
          "Handles the ball straight from a team-mate's throw-in or kick-in.",
          "Wastes time.",
        ],
      },
      { kind: "league", text: "In Wise SFL a goalkeeper who holds the ball for more than six seconds gets a yellow card. Sliding is banned: any slide is a foul, and a penalty if it happens inside the penalty area." },
      {
        kind: "card",
        tone: "yellow",
        title: "Yellow card: a caution when the player",
        items: [
          "is guilty of unsporting behaviour;",
          "shows dissent by word or action;",
          "keeps breaking the laws;",
          "delays the restart of play;",
          "doesn't keep the required distance at a corner kick or free kick;",
          "enters the field without the referee's permission (other than as a substitute);",
          "deliberately leaves the field without the referee's permission (other than as a substitute);",
          "denies an obvious goal-scoring chance with an offence while challenging for the ball inside the penalty area (a penalty kick is also given);",
          "slide tackles, or tries to, in a dangerous way or repeatedly.",
        ],
      },
      {
        kind: "card",
        tone: "red",
        title: "Red card: sent off when the player",
        items: [
          "is guilty of serious foul play;",
          "is guilty of violent conduct;",
          "spits at an opponent or anyone else;",
          "denies a goal or an obvious goal-scoring chance by deliberately handling the ball (not a goalkeeper inside their own area);",
          "denies an obvious goal-scoring chance with a free-kick offence outside the penalty area, or inside it with no attempt or chance to play the ball (a penalty kick is given);",
          "uses offensive, insulting or abusive language or gestures;",
          "gets a second yellow card in the same match.",
        ],
      },
    ],
  },
  {
    n: 13,
    slug: "free-kicks",
    title: "Free kicks",
    short: "Every free kick is indirect. Opponents 5 m away. Defenders' kicks from their own area must leave the area.",
    blocks: [
      {
        kind: "list",
        items: [
          "Every free kick is indirect: a goal only counts if another player touches the ball before it goes in.",
          "The ball must be stationary, and the kicker may not touch it again until another player has.",
          "From inside your own penalty area: opponents stay at least 5 m (16 ft) away and outside the area until the ball leaves it. The ball is in play once it is kicked directly out of the area; if it doesn't leave the area, the kick is retaken.",
          "From outside your own penalty area: opponents stay at least 5 m (16 ft) away until the ball is in play, unless they are standing on their own goal line between the posts. The ball is in play once it is kicked and moves.",
          "If an opponent comes too close or into the area before the kick, the referee delays it until they move back.",
          "The defending team may take a free kick from any point inside its own penalty area.",
          "An attacking free kick inside the opponents' penalty area (other than a penalty) is taken from the nearest point on the penalty-area line, at least 1 m from the goal line.",
        ],
      },
    ],
  },
  {
    n: 14,
    slug: "penalty-kick",
    title: "The penalty kick",
    short: "From the 9 m spot. Everyone else behind the ball, outside the area and 5 m away. Keeper on the line.",
    blocks: [
      {
        kind: "list",
        items: [
          "A penalty kick is taken from the penalty spot.",
          "Apart from the kicker and the goalkeeper, every player stays on the field, outside the penalty area, behind the ball and at least 5 m (16 ft) from it.",
          "The goalkeeper stays on the goal line between the posts and may not move forward off the line until the ball is kicked.",
          "The kicker must kick the ball forward and may not touch it again until another player has.",
          "The ball is in play once it is kicked and moves. A goal can be scored directly from a penalty.",
        ],
      },
      {
        kind: "sanction",
        items: [
          "Defending team breaks the law: the kick is retaken if it didn't produce a goal.",
          "Attacking team breaks the law: a goal is disallowed and the kick is retaken.",
        ],
      },
      { kind: "league", text: "The goalkeeper must keep at least one foot on the goal line. If anyone other than the kicker and the keeper is inside the area, the penalty is retaken." },
    ],
  },
  {
    n: 15,
    slug: "kick-in",
    title: "The kick-in (throw-in)",
    short: "Ball over the sideline: kick-in to the other team, within 1 m of where it went out. No goal direct.",
    blocks: [
      {
        kind: "list",
        items: [
          "When the whole ball crosses the sideline, the team that didn't touch it last restarts with a kick-in.",
          "It is taken within 1 m of where the ball crossed the line.",
          "The kicker may not touch the ball again until another player has.",
          "A goal cannot be scored directly from a kick-in.",
        ],
      },
      { kind: "league", text: "In Wise SFL the ball is thrown in by hand, never kicked in. A throw-in by foot is not allowed." },
    ],
  },
  {
    n: 16,
    slug: "goal-kick",
    title: "The goal kick",
    short: "Attackers put it over the goal line: goal kick from anywhere in the area. Opponents outside and 5 m away.",
    blocks: [
      {
        kind: "list",
        items: [
          "When the whole ball crosses the goal line outside the goal, last touched by an attacker, the defending team takes a goal kick.",
          "The ball is placed anywhere inside the penalty area.",
          "The kicker may not touch it again until another player has.",
          "Opponents stay outside the penalty area and at least 5 m (16 ft) from the ball until it has left the area.",
          "A goal cannot be scored directly from a goal kick.",
        ],
      },
      { kind: "league", text: "If a goalkeeper's throw-out goes straight into the other goal without anyone touching it, a goal kick is given instead of a goal." },
    ],
  },
  {
    n: 17,
    slug: "corner-kick",
    title: "The corner kick",
    short: "Defenders put it over the goal line: corner from the arc. Opponents 5 m away until it's kicked.",
    blocks: [
      {
        kind: "list",
        items: [
          "When the whole ball crosses the goal line outside the goal, last touched by a defender, the attacking team takes a corner kick.",
          "The whole ball is placed on or inside the corner arc.",
          "Opponents may not come within 5 m (16 ft) until the ball is in play (kicked and moving).",
          "The kicker may not touch the ball again until another player has.",
          "Under these laws a goal cannot be scored directly from a corner kick.",
        ],
      },
      { kind: "league", text: "In Wise SFL a goal scored directly from a corner kick counts." },
    ],
  },
];

/** Headline facts for the top of the page. */
export const LAW_FACTS = [
  { big: "8 v 8", label: "including the keeper" },
  { big: "2 × 25′", label: "with a 5′ break" },
  { big: "No", label: "offside" },
  { big: "Indirect", label: "every free kick" },
  { big: "5 m", label: "at free kicks, corners & goal kicks" },
  { big: "No slide", label: "tackles" },
];

/** Referee cheat sheet: what happened → how play restarts. */
export const RESTARTS = [
  { what: "Foul or handball", restart: "Indirect free kick where it happened", dist: "5 m" },
  { what: "Foul inside your own area, denying a clear chance", restart: "Penalty kick (9 m spot) + card", dist: "5 m, behind the ball" },
  { what: "Ball over the sideline", restart: "Throw-in by hand, within 1 m of where it went out", dist: "" },
  { what: "Attacker puts it over the goal line", restart: "Goal kick from anywhere in the area", dist: "5 m, outside the area" },
  { what: "Defender puts it over the goal line", restart: "Corner kick from the arc", dist: "5 m" },
  { what: "Goal, start of a half", restart: "Kick-off from the centre", dist: "3 m" },
  { what: "Ball hits the ceiling (indoors)", restart: "Indirect free kick below where it hit", dist: "5 m" },
  { what: "Attacking free kick inside their area", restart: "From the penalty-area line, at least 1 m from goal", dist: "5 m" },
];

export function lawText(l: Law): string {
  return [
    l.title,
    l.short,
    ...l.blocks.flatMap((b) => ("items" in b ? [b.kind === "list" ? (b.title ?? "") : b.kind === "card" ? b.title : "", ...b.items] : [b.text])),
  ].join(" ");
}

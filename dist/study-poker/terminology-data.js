/* Original teaching definitions and examples; NL Hold’em focus. */
(function(root){const categories=[
  {
    "id": "basics",
    "title": "The table & the hand",
    "subtitle": "Start here: cards, chips, pots and the four streets.",
    "icon": "♠",
    "level": "Foundation",
    "terms": [
      {
        "id": "basics-1",
        "name": "Hole cards",
        "definition": "Private cards dealt to a player, used with the board to make a hand.",
        "example": "In Hold’em, you receive A♠ Q♠ face down.",
        "trap": "You do not have to use both hole cards in Hold’em."
      },
      {
        "id": "basics-2",
        "name": "Community cards / Board",
        "definition": "Face-up cards shared by all players in a community-card game.",
        "example": "The board is K♣ 7♦ 2♠ 9♥ J♣.",
        "trap": "Shared cards can improve more than one player."
      },
      {
        "id": "basics-3",
        "name": "Pre-flop",
        "definition": "The betting round after hole cards are dealt and before the flop.",
        "example": "You raise with AK before any community cards appear.",
        "trap": "The blinds are already in the pot."
      },
      {
        "id": "basics-4",
        "name": "Flop",
        "definition": "The first three community cards, dealt together.",
        "example": "The dealer reveals A♦ 8♣ 3♠.",
        "trap": "The flop is three cards, not three separate betting rounds."
      },
      {
        "id": "basics-5",
        "name": "Turn / Fourth street",
        "definition": "The fourth community card and the betting round that follows it.",
        "example": "A 9♥ joins the three-card flop.",
        "trap": "There is still one community card to come."
      },
      {
        "id": "basics-6",
        "name": "River / Fifth street",
        "definition": "The fifth and final community card and the last betting round.",
        "example": "A Q♣ completes the board.",
        "trap": "A missed draw cannot improve after the river."
      },
      {
        "id": "basics-7",
        "name": "Showdown",
        "definition": "Comparing eligible live hands after betting ends to determine the winner.",
        "example": "Two players call the river and reveal their hands.",
        "trap": "A hand can end without showdown when everyone else folds."
      },
      {
        "id": "basics-8",
        "name": "Pot",
        "definition": "Chips committed to the hand that eligible players compete to win.",
        "example": "Two players contribute 10 BB each: their contributions total 20 BB.",
        "trap": "An uncalled excess bet is returned, not won from an opponent."
      },
      {
        "id": "basics-9",
        "name": "Small blind / SB",
        "definition": "A compulsory live bet usually posted directly left of the button.",
        "example": "At 100/200, the small blind posts 100.",
        "trap": "Heads-up, the button posts the small blind."
      },
      {
        "id": "basics-10",
        "name": "Big blind / BB",
        "definition": "The larger compulsory live bet, also used as a unit for stack sizes.",
        "example": "With a 200 big blind, 6,000 chips equals 30 BB.",
        "trap": "BB as a stack unit is not a fixed cash value."
      },
      {
        "id": "basics-11",
        "name": "Ante",
        "definition": "A forced contribution separate from a live bet that increases the starting pot.",
        "example": "Each player posts 25 before a 100/200 hand.",
        "trap": "An ante does not reduce the amount needed to call a bet."
      },
      {
        "id": "basics-12",
        "name": "Big-blind ante / BBA",
        "definition": "An ante paid by the big-blind seat on behalf of the table under the event’s structure.",
        "example": "At 100/200 with a 200 BBA, the BB seat posts 400 total.",
        "trap": "Posting priority when short depends on the applicable rules."
      },
      {
        "id": "basics-13",
        "name": "Stack",
        "definition": "The chips a player has available at the table.",
        "example": "Your stack is 20,000 chips.",
        "trap": "Tournament chips are not normally redeemable at face value."
      },
      {
        "id": "basics-14",
        "name": "Effective stack",
        "definition": "The maximum stack amount two players can contest, limited by the shorter starting stack.",
        "example": "You have 50 BB and the opponent 20 BB: effective stack is 20 BB.",
        "trap": "Multiway hands can have different effective stacks for different pairs of players."
      }
    ],
    "demo": {
      "title": "Follow the streets",
      "frames": [
        "Blinds posted · pot 1.5 BB",
        "Pre-flop · two private cards each",
        "Flop · three shared cards",
        "Turn · fourth shared card",
        "River · fifth shared card",
        "Showdown · compare the best five"
      ]
    },
    "order": [
      "Pre-flop",
      "Flop",
      "Turn",
      "River"
    ],
    "orderPrompt": "Arrange this example in order."
  },
  {
    "id": "positions",
    "title": "Position & action order",
    "subtitle": "Learn the seats and why acting later changes information.",
    "icon": "◎",
    "level": "Foundation",
    "terms": [
      {
        "id": "positions-1",
        "name": "Dealer button / BTN",
        "definition": "The marker identifying the dealer position; usually the last seat to act after the flop.",
        "example": "The button moves clockwise after a completed hand, subject to table rules.",
        "trap": "The button is not always the first pre-flop actor."
      },
      {
        "id": "positions-2",
        "name": "Under the gun / UTG",
        "definition": "The first seat to act pre-flop at a table with more than two players.",
        "example": "At nine-handed Hold’em, UTG acts immediately after the big blind.",
        "trap": "UTG is an early position, not the seat after the button."
      },
      {
        "id": "positions-3",
        "name": "UTG+1 / UTG+2",
        "definition": "The next two seats clockwise after UTG when the table has enough players.",
        "example": "At a nine-handed table, UTG+1 acts after UTG.",
        "trap": "Seat labels change as the table becomes shorter."
      },
      {
        "id": "positions-4",
        "name": "Early position / EP",
        "definition": "Seats that act near the beginning of pre-flop action.",
        "example": "UTG has many players still to act behind.",
        "trap": "Early-position ranges are context-dependent, not one universal chart."
      },
      {
        "id": "positions-5",
        "name": "Middle position / MP",
        "definition": "Seats between the earliest positions and the late positions.",
        "example": "At a full table, a middle-position opener still has several players behind.",
        "trap": "Exact labels depend on table size and naming convention."
      },
      {
        "id": "positions-6",
        "name": "Lojack / LJ",
        "definition": "The seat three places before the button at a sufficiently large table.",
        "example": "The order is LJ, HJ, CO, BTN.",
        "trap": "At six-max, the lojack is commonly also called UTG."
      },
      {
        "id": "positions-7",
        "name": "Hijack / HJ",
        "definition": "The seat two places before the button.",
        "example": "HJ acts immediately before CO pre-flop.",
        "trap": "It is not the same seat as the cutoff."
      },
      {
        "id": "positions-8",
        "name": "Cutoff / CO",
        "definition": "The seat immediately before the button.",
        "example": "CO raises, then BTN decides whether to continue.",
        "trap": "The cutoff is not guaranteed to have post-flop position if BTN calls."
      },
      {
        "id": "positions-9",
        "name": "Late position / LP",
        "definition": "Seats near the end of pre-flop action, commonly CO and BTN.",
        "example": "Fewer players remain behind a button open.",
        "trap": "LP can also mean loose-passive in a player-style discussion."
      },
      {
        "id": "positions-10",
        "name": "In position / IP",
        "definition": "Acting after a particular opponent on a post-flop betting round.",
        "example": "BTN acts after a big-blind caller on the flop.",
        "trap": "Position is relative to an opponent, especially in multiway pots."
      },
      {
        "id": "positions-11",
        "name": "Out of position / OOP",
        "definition": "Acting before a particular opponent after the flop.",
        "example": "The small blind acts before BTN on the flop.",
        "trap": "Being last pre-flop as BB does not mean being last post-flop."
      },
      {
        "id": "positions-12",
        "name": "Heads-up action order",
        "definition": "With two players, the button is the small blind and acts first pre-flop, then last post-flop.",
        "example": "BTN/SB calls; BB checks. On the flop BB acts first.",
        "trap": "Full-ring action order cannot be copied unchanged into heads-up play."
      },
      {
        "id": "positions-13",
        "name": "Action on you",
        "definition": "It is your turn to make a legal decision.",
        "example": "The player before you calls and the dealer looks toward you.",
        "trap": "Acting out of turn can affect the hand and trigger a ruling."
      },
      {
        "id": "positions-14",
        "name": "Straddle",
        "definition": "An optional extra blind bet permitted in some cash games, with location and action order set by house rules.",
        "example": "A room permits a 2 BB UTG straddle before cards are dealt.",
        "trap": "Straddles are not universal and are not standard tournament blinds."
      }
    ],
    "demo": {
      "title": "Action order at nine-max",
      "frames": [
        "Pre-flop starts at UTG",
        "Action travels clockwise toward BTN",
        "SB then BB complete pre-flop order",
        "Post-flop starts with the first live seat left of BTN"
      ]
    },
    "order": [
      "UTG",
      "HJ",
      "CO",
      "BTN"
    ],
    "orderPrompt": "Arrange these seats in nine-max pre-flop action order, earliest first."
  },
  {
    "id": "actions",
    "title": "Bets, raises & decisions",
    "subtitle": "Understand what each action commits you to.",
    "icon": "↗",
    "level": "Foundation",
    "terms": [
      {
        "id": "actions-1",
        "name": "Fold",
        "definition": "Give up your hand and any claim to the pot.",
        "example": "You release 72o when facing a raise.",
        "trap": "Money already committed stays in the pot."
      },
      {
        "id": "actions-2",
        "name": "Check",
        "definition": "Decline to bet when you owe no additional chips on that street.",
        "example": "Everyone checks a flop with no bet outstanding.",
        "trap": "You cannot check when facing an unpaid bet."
      },
      {
        "id": "actions-3",
        "name": "Call",
        "definition": "Match the outstanding bet, up to your available stack.",
        "example": "You have posted 1 BB and face 3 BB total: call 2 BB more.",
        "trap": "A call amount and total contribution are different numbers."
      },
      {
        "id": "actions-4",
        "name": "Bet",
        "definition": "Put in the first voluntary wager on a betting round.",
        "example": "Everyone checks to you on the flop and you bet 4 BB.",
        "trap": "Pre-flop, increasing the live big blind is a raise."
      },
      {
        "id": "actions-5",
        "name": "Raise",
        "definition": "Increase an existing wager, subject to the betting rules.",
        "example": "A player bets 5 BB; you raise to 15 BB.",
        "trap": "Raise to 15 means 15 total, not 15 extra."
      },
      {
        "id": "actions-6",
        "name": "Open-raise / RFI",
        "definition": "Make the first voluntary raise when no one has entered the pot voluntarily.",
        "example": "Folds reach CO, who raises to 2.5 BB.",
        "trap": "RFI means raise first in; raising over a limper is not RFI."
      },
      {
        "id": "actions-7",
        "name": "Limp / Open-limp",
        "definition": "Enter an unraised pot by calling the big blind; open-limp means being first to do so.",
        "example": "UTG calls 1 BB rather than raising.",
        "trap": "A limp is a call, not a small raise."
      },
      {
        "id": "actions-8",
        "name": "Overlimp",
        "definition": "Call the big blind after someone else has already limped.",
        "example": "UTG limps; HJ also calls 1 BB.",
        "trap": "This is different from calling an open-raise."
      },
      {
        "id": "actions-9",
        "name": "3-bet",
        "definition": "The third bet in a betting sequence; pre-flop the big blind counts as the first bet.",
        "example": "BB is 1, CO opens to 2.5, BTN re-raises to 8: BTN 3-bets.",
        "trap": "A 3-bet does not mean a raise to exactly three times the prior amount."
      },
      {
        "id": "actions-10",
        "name": "4-bet",
        "definition": "A raise following a 3-bet.",
        "example": "CO opens to 2.5, BTN makes it 8, CO raises to 20.",
        "trap": "The name describes the sequence, not a required size."
      },
      {
        "id": "actions-11",
        "name": "All-in / Shove / Jam",
        "definition": "Commit all remaining chips to the hand.",
        "example": "With 12 BB total, you shove all 12 BB pre-flop.",
        "trap": "An all-in smaller than a full raise may not reopen raising rights."
      },
      {
        "id": "actions-12",
        "name": "Minimum raise",
        "definition": "The smallest full raise allowed; in no-limit it uses at least the last full bet or raise increment.",
        "example": "A bet of 10 is raised to 30: the increase is 20, so the next full raise is at least 50.",
        "trap": "Doubling the latest total is not the general rule."
      },
      {
        "id": "actions-13",
        "name": "Isolation raise / Iso",
        "definition": "Raise after one or more players enter, aiming to play against fewer opponents.",
        "example": "A player limps; BTN raises to discourage extra callers.",
        "trap": "Isolation is an intention, not a guarantee of one caller."
      },
      {
        "id": "actions-14",
        "name": "Squeeze",
        "definition": "A re-raise after a raise and at least one call.",
        "example": "HJ opens, CO calls, BTN 3-bets.",
        "trap": "A re-raise without a caller is not normally called a squeeze."
      },
      {
        "id": "actions-15",
        "name": "Cold call",
        "definition": "Call a raise without having voluntarily invested earlier in the betting sequence.",
        "example": "CO opens and BTN calls the raise.",
        "trap": "Calling a re-raise after you opened is not a cold call."
      },
      {
        "id": "actions-16",
        "name": "Flat call / Flat",
        "definition": "Call rather than raise when raising is an available option.",
        "example": "BTN flats a CO open.",
        "trap": "Flat is usually a synonym for call, not a separate legal action."
      },
      {
        "id": "actions-17",
        "name": "Check-raise",
        "definition": "Check first, then raise after another player bets on the same street.",
        "example": "BB checks; BTN bets 3 BB; BB raises to 10 BB.",
        "trap": "The initial check does not end your action if someone bets."
      },
      {
        "id": "actions-18",
        "name": "Re-raise",
        "definition": "Raise after a previous raise.",
        "example": "You open, an opponent raises, and you raise again.",
        "trap": "Use the action sequence to distinguish a 3-bet from a 4-bet."
      }
    ],
    "demo": {
      "title": "An open and a re-raise",
      "frames": [
        "SB posts 0.5 · BB posts 1",
        "CO raises to 2.5 BB",
        "BTN 3-bets to 8 BB",
        "CO calls 5.5 more · both now have 8 in"
      ]
    },
    "order": [
      "Big blind posted",
      "Open-raise",
      "3-bet",
      "4-bet"
    ],
    "orderPrompt": "Arrange this example in order."
  },
  {
    "id": "hands",
    "title": "Hands & hand rankings",
    "subtitle": "Read notation and compare the best five cards.",
    "icon": "♣",
    "level": "Foundation",
    "terms": [
      {
        "id": "hands-1",
        "name": "High card",
        "definition": "A five-card hand with no pair, straight or flush, ranked by its highest differing card.",
        "example": "A K 9 6 3 of mixed suits is ace-high.",
        "trap": "All five cards may matter when comparing high-card hands."
      },
      {
        "id": "hands-2",
        "name": "One pair",
        "definition": "Two cards of one rank plus three side cards.",
        "example": "A A K 9 4 is one pair, aces.",
        "trap": "Matching the pair does not necessarily tie the hand; compare kickers."
      },
      {
        "id": "hands-3",
        "name": "Two pair",
        "definition": "Two cards of one rank and two of another, plus a fifth card.",
        "example": "K K 8 8 A is kings and eights.",
        "trap": "Compare the higher pair first, then the lower pair, then the kicker."
      },
      {
        "id": "hands-4",
        "name": "Three of a kind",
        "definition": "Three cards of the same rank plus two side cards.",
        "example": "Q Q Q A 7 is three queens.",
        "trap": "Three of a kind loses to a straight in standard Hold’em."
      },
      {
        "id": "hands-5",
        "name": "Straight",
        "definition": "Five consecutive ranks, regardless of suit.",
        "example": "5 6 7 8 9 is a nine-high straight.",
        "trap": "An ace can be high or low, but cannot wrap around K-A-2."
      },
      {
        "id": "hands-6",
        "name": "Flush",
        "definition": "Five cards of the same suit, not all consecutive.",
        "example": "A♠ J♠ 8♠ 6♠ 2♠ is an ace-high flush.",
        "trap": "Suits do not break ties in standard Hold’em hand rankings."
      },
      {
        "id": "hands-7",
        "name": "Full house / Boat",
        "definition": "Three of one rank plus two of another.",
        "example": "8 8 8 K K is eights full of kings.",
        "trap": "Compare the three-of-a-kind rank first, not the pair."
      },
      {
        "id": "hands-8",
        "name": "Four of a kind / Quads",
        "definition": "Four cards of the same rank plus a kicker.",
        "example": "9 9 9 9 A is four nines.",
        "trap": "A shared four-of-a-kind board can make the kicker decisive."
      },
      {
        "id": "hands-9",
        "name": "Straight flush / Royal flush",
        "definition": "Five consecutive cards of one suit; ace-high is called a royal flush.",
        "example": "T♥ J♥ Q♥ K♥ A♥ is a royal flush.",
        "trap": "A royal flush is the highest straight flush, not an extra card combination rule."
      },
      {
        "id": "hands-10",
        "name": "Pocket pair",
        "definition": "Your two Hold’em hole cards have the same rank.",
        "example": "7♠ 7♦ is a pocket pair.",
        "trap": "There are six suit combinations for each pocket pair before blockers."
      },
      {
        "id": "hands-11",
        "name": "Suited / Offsuit",
        "definition": "Suited hole cards share a suit; offsuit hole cards have different suits.",
        "example": "AKs includes A♠ K♠; AKo includes A♠ K♥.",
        "trap": "Suited does not mean connected in rank."
      },
      {
        "id": "hands-12",
        "name": "Connector / Gapper",
        "definition": "Starting cards adjacent in rank, or separated by missing ranks.",
        "example": "98 is connected; 97 is a one-gapper.",
        "trap": "Suited connectors are not automatically profitable in every position."
      },
      {
        "id": "hands-13",
        "name": "Broadway / Wheel",
        "definition": "Broadway is the ace-high straight; a wheel is the ace-low straight.",
        "example": "T-J-Q-K-A is Broadway; A-2-3-4-5 is a wheel.",
        "trap": "Broadway cards also refers to individual ranks T through A."
      },
      {
        "id": "hands-14",
        "name": "Kicker",
        "definition": "A side card used to break a tie between otherwise matching hand ranks.",
        "example": "AK beats AQ on A-9-7-4-2 because K beats Q.",
        "trap": "Only the best five cards count; a sixth card never breaks a tie."
      },
      {
        "id": "hands-15",
        "name": "Set / Trips",
        "definition": "Both are three of a kind: a set uses a pocket pair; trips usually uses a paired board and one hole card.",
        "example": "77 on K-7-2 is a set; A7 on 7-7-K is trips.",
        "trap": "Their visibility and possible opponent hands differ."
      },
      {
        "id": "hands-16",
        "name": "Overpair / Underpair",
        "definition": "A pocket pair higher than every board rank, or lower than every board rank.",
        "example": "QQ on J-7-2 is an overpair; 22 on K-9-6 is an underpair.",
        "trap": "An overpair is still only one pair."
      },
      {
        "id": "hands-17",
        "name": "Top pair / Bottom pair",
        "definition": "Pairing the board’s highest or lowest rank with a hole card.",
        "example": "AQ on Q-8-3 makes top pair; A3 makes bottom pair.",
        "trap": "Top pair can still lose to two pair, sets or stronger hands."
      },
      {
        "id": "hands-18",
        "name": "Nuts / Second nuts",
        "definition": "The strongest currently possible hand, or the next strongest, given the board.",
        "example": "On A♠ K♠ Q♠ J♠ 2♦, T♠ in your hand makes the nut straight flush.",
        "trap": "The nuts can change when another community card is dealt."
      }
    ],
    "demo": {
      "title": "Pair versus pair",
      "frames": [
        "Hero holds A♠ K♥",
        "Opponent holds A♦ Q♣",
        "Board A♥ 9♣ 7♦ 4♠ 2♥",
        "Both have aces · hero’s king kicker wins"
      ]
    },
    "order": [
      "One pair",
      "Two pair",
      "Straight",
      "Flush"
    ],
    "orderPrompt": "Arrange these standard Hold’em hand ranks from weakest to strongest."
  },
  {
    "id": "draws",
    "title": "Boards & drawing hands",
    "subtitle": "Spot textures, outs and ways a hand can improve.",
    "icon": "◇",
    "level": "Intermediate",
    "terms": [
      {
        "id": "draws-1",
        "name": "Draw",
        "definition": "A hand that needs additional cards to make a target made hand.",
        "example": "Four spades with one card to come is a flush draw.",
        "trap": "A draw is not a completed hand."
      },
      {
        "id": "draws-2",
        "name": "Out",
        "definition": "An unseen card that would improve you to the winning hand under the stated assumptions.",
        "example": "Against one pair, some cards completing your flush may be outs.",
        "trap": "Improving your hand is not always enough to win."
      },
      {
        "id": "draws-3",
        "name": "Flush draw",
        "definition": "A holding with four cards of a suit that could become a five-card flush.",
        "example": "A♠ Q♠ on 9♠ 4♠ 2♦ has a flush draw.",
        "trap": "Nine unseen spades are potential completions, but not always clean winning outs."
      },
      {
        "id": "draws-4",
        "name": "Open-ended straight draw / OESD",
        "definition": "Four consecutive ranks that can complete a straight at either end.",
        "example": "98 on 7-6-K can improve with a 5 or T.",
        "trap": "Eight completion cards may not all be winning outs."
      },
      {
        "id": "draws-5",
        "name": "Gutshot / Inside straight draw",
        "definition": "A straight draw needing one specific missing rank inside the sequence.",
        "example": "98 on 6-5-K needs a 7 to complete a straight.",
        "trap": "A standard gutshot has four rank-completion cards before other blockers."
      },
      {
        "id": "draws-6",
        "name": "Double gutshot",
        "definition": "Two distinct inside-straight completions available to the same holding.",
        "example": "JT on A-Q-8 can complete with a K or 9.",
        "trap": "Do not count the same card twice when combining draws."
      },
      {
        "id": "draws-7",
        "name": "Backdoor draw / Runner-runner",
        "definition": "A draw requiring useful cards on both turn and river.",
        "example": "A♠ Q♠ on K♠ 7♦ 2♣ needs two more spades for a flush.",
        "trap": "The usual one-card draw shortcut does not apply directly."
      },
      {
        "id": "draws-8",
        "name": "Combo draw",
        "definition": "A hand with more than one drawing route, such as a flush draw and straight draw.",
        "example": "9♠ 8♠ on 7♠ 6♦ K♠ has straight and flush possibilities.",
        "trap": "Overlapping outs must only be counted once."
      },
      {
        "id": "draws-9",
        "name": "Clean out / Dirty out",
        "definition": "A clean out is expected to win; a dirty out may improve you but still lose.",
        "example": "A flush-completing card that also pairs the board may allow a full house.",
        "trap": "Whether an out is clean depends on the opponent’s possible hands."
      },
      {
        "id": "draws-10",
        "name": "Drawing dead",
        "definition": "Having no possible remaining runout that wins the hand.",
        "example": "Your flush draw cannot beat an opponent’s already-made full house if no winning improvement remains.",
        "trap": "Being a large underdog is not necessarily drawing dead."
      },
      {
        "id": "draws-11",
        "name": "Redraw",
        "definition": "A chance to improve further after making a hand or being overtaken.",
        "example": "A set faces a made straight but can improve to a full house or quads.",
        "trap": "A made hand can still have a draw to something stronger."
      },
      {
        "id": "draws-12",
        "name": "Dry board",
        "definition": "A board with relatively few immediate straight or flush draws.",
        "example": "K♣ 7♦ 2♠ is relatively dry.",
        "trap": "Dry does not mean nobody connected with the board."
      },
      {
        "id": "draws-13",
        "name": "Wet / Coordinated board",
        "definition": "A board offering many straight, flush or connected-hand possibilities.",
        "example": "J♠ T♠ 9♦ is highly coordinated.",
        "trap": "Board texture depends partly on the ranges involved."
      },
      {
        "id": "draws-14",
        "name": "Rainbow / Two-tone / Monotone",
        "definition": "A flop with three suits, two suits, or one suit respectively.",
        "example": "A♣ 7♦ 2♥ is rainbow; A♠ 7♠ 2♠ is monotone.",
        "trap": "These words describe suits, not how strong your hand is."
      },
      {
        "id": "draws-15",
        "name": "Paired board",
        "definition": "A board containing at least two cards of the same rank.",
        "example": "K-K-5 is a paired flop.",
        "trap": "A paired board can allow full houses and quads."
      },
      {
        "id": "draws-16",
        "name": "Overcard / Scare card",
        "definition": "An overcard ranks above a reference card; a scare card may credibly strengthen an opponent’s range.",
        "example": "An ace turn above a Q-high flop may be a scare card for some hands.",
        "trap": "A scary-looking card does not automatically help the opponent."
      },
      {
        "id": "draws-17",
        "name": "Blank / Brick",
        "definition": "A card that appears to change relevant hand strengths or draws very little.",
        "example": "An offsuit 2 on a disconnected high-card board may be a brick.",
        "trap": "A card’s effect is range-dependent."
      },
      {
        "id": "draws-18",
        "name": "Counterfeit",
        "definition": "A board card reduces the value of your holding by making its contribution redundant or less useful.",
        "example": "You hold 22 on A-A-K; a second K gives everyone aces and kings, often leaving your deuce kicker behind.",
        "trap": "Counterfeiting does not mean your cards are physically replaced."
      }
    ],
    "demo": {
      "title": "A flush draw arrives",
      "frames": [
        "Hero holds A♠ Q♠",
        "Flop 9♠ 4♠ 2♦ · four spades available",
        "Turn 7♥ · draw has not arrived",
        "River 6♠ · hero makes an ace-high flush"
      ]
    },
    "order": [
      "Hole cards dealt",
      "Flop reveals a draw",
      "Turn is dealt",
      "River is dealt"
    ],
    "orderPrompt": "Arrange this example in order."
  },
  {
    "id": "ranges",
    "title": "Ranges & combinations",
    "subtitle": "Understand the exact language used in Poker Coach.",
    "icon": "▦",
    "level": "Intermediate",
    "terms": [
      {
        "id": "ranges-1",
        "name": "Range",
        "definition": "The set of possible hands assigned to a player in a particular situation.",
        "example": "You model a tight re-raise as QQ, KK, AA and AK.",
        "trap": "A range is an assumption, not knowledge of hidden cards."
      },
      {
        "id": "ranges-2",
        "name": "Hand combination / Combo",
        "definition": "One specific pair of hole cards, including suits.",
        "example": "A♠ K♠ is one combination of AKs.",
        "trap": "169 hand types represent 1,326 two-card combinations before blockers."
      },
      {
        "id": "ranges-3",
        "name": "Hand weight / Frequency",
        "definition": "A relative weight describing how much of a hand is included in a modeled range.",
        "example": "AA:100 and KK:50 weights each AA combination twice as much as each KK combination.",
        "trap": "100% weight is not 100% winning probability."
      },
      {
        "id": "ranges-4",
        "name": "Blocker / Card removal",
        "definition": "A known card removes opponent combinations containing that exact card.",
        "example": "Holding A♠ removes every opponent hand containing A♠.",
        "trap": "Blocking a strong hand does not guarantee a profitable bluff."
      },
      {
        "id": "ranges-5",
        "name": "Unblocker",
        "definition": "A card choice that leaves relevant opponent combinations available.",
        "example": "A bluff that does not hold missed-flush cards can leave more missed draws for the opponent.",
        "trap": "What you want to unblock depends on the action and range model."
      },
      {
        "id": "ranges-6",
        "name": "Tight range / Wide range",
        "definition": "A tight range includes relatively few hands; a wide range includes many.",
        "example": "A 5% starting range is narrower than a 40% range.",
        "trap": "Range width alone does not reveal its exact composition."
      },
      {
        "id": "ranges-7",
        "name": "Linear / Merged range",
        "definition": "A range built mostly from progressively strong hands rather than separated extremes.",
        "example": "A re-raising range contains premiums and the next-best playable hands.",
        "trap": "Its precise boundary depends on the situation."
      },
      {
        "id": "ranges-8",
        "name": "Polarized range",
        "definition": "A range concentrated in strong value hands and weaker bluffs, with fewer medium-strength hands.",
        "example": "A large river bet may represent a strong hand or a bluff.",
        "trap": "Polarized does not mean every bet is a bluff."
      },
      {
        "id": "ranges-9",
        "name": "Capped range",
        "definition": "A range believed to lack some of the strongest possible hands after its action history.",
        "example": "A player who rarely slowplays may be capped after checking a certain spot.",
        "trap": "A range is not capped solely because someone checked once."
      },
      {
        "id": "ranges-10",
        "name": "Uncapped range",
        "definition": "A range that can still include the strongest relevant hands.",
        "example": "A pre-flop raiser can retain AA in many scenarios.",
        "trap": "Uncapped does not mean the player actually has a premium hand."
      },
      {
        "id": "ranges-11",
        "name": "Range advantage",
        "definition": "An advantage of one range over another, commonly in average equity on a board.",
        "example": "A high-card board may favor a tight opening range over a loose calling range.",
        "trap": "Average range strength does not prove every hand should bet."
      },
      {
        "id": "ranges-12",
        "name": "Nut advantage",
        "definition": "Having more of the strongest relevant combinations than the opposing range.",
        "example": "One range can contain more sets or nut straights on a particular board.",
        "trap": "Nut advantage and overall range advantage are different."
      },
      {
        "id": "ranges-13",
        "name": "Range versus range",
        "definition": "Comparing two collections of possible hands rather than two exact holdings.",
        "example": "Compare a CO opening range against a BTN calling range on a flop.",
        "trap": "Your exact hand can perform differently from your range average."
      },
      {
        "id": "ranges-14",
        "name": "Range narrowing",
        "definition": "Updating possible hands as new actions and cards provide information.",
        "example": "After a tight player raises a river bet, remove some weak hands from your estimate.",
        "trap": "Do not remove every bluff unless evidence supports that assumption."
      }
    ],
    "demo": {
      "title": "Known cards remove combinations",
      "frames": [
        "Start with six AA combinations",
        "Hero is known to hold A♠",
        "Remove every AA combination containing A♠",
        "Three opponent AA combinations remain"
      ]
    },
    "order": [
      "Record known cards",
      "Remove blocked combinations",
      "Assign remaining hand weights",
      "Estimate equity against the range"
    ],
    "orderPrompt": "Arrange this example in order."
  },
  {
    "id": "math",
    "title": "Odds, equity & expected value",
    "subtitle": "Use numbers without confusing probability and strategy.",
    "icon": "%",
    "level": "Intermediate",
    "terms": [
      {
        "id": "math-1",
        "name": "Equity",
        "definition": "Your expected share of the pot at showdown against a specified hand or range, including ties.",
        "example": "Winning 40% and tying 10% heads-up gives 45% equity.",
        "trap": "Equity is not the chance an opponent folds."
      },
      {
        "id": "math-2",
        "name": "Pot odds",
        "definition": "The price of a call relative to the pot you can win; a percentage threshold uses call cost divided by final pot after calling.",
        "example": "The pot is 150 after a bet; calling 50 makes 200: threshold 25%.",
        "trap": "Include the opponent’s bet and your call in the final pot."
      },
      {
        "id": "math-3",
        "name": "Implied odds",
        "definition": "Potential future winnings that may make a drawing call more attractive than immediate pot odds alone.",
        "example": "A small call might win additional bets when a well-hidden draw arrives.",
        "trap": "Future payment is uncertain, not guaranteed money."
      },
      {
        "id": "math-4",
        "name": "Reverse implied odds",
        "definition": "Potential future losses after improving to a hand that is still second-best.",
        "example": "A weak ace makes top pair and pays a stronger ace on later streets.",
        "trap": "Making your draw does not always protect you from larger losses."
      },
      {
        "id": "math-5",
        "name": "Fold equity",
        "definition": "The contribution to an action’s value from opponents sometimes folding.",
        "example": "A bluff can win the existing pot without reaching showdown.",
        "trap": "It is separate from showdown equity."
      },
      {
        "id": "math-6",
        "name": "Expected value / EV",
        "definition": "The probability-weighted average net result of an action over repeated comparable situations.",
        "example": "A 50% chance to gain 20 and 50% chance to lose 10 has EV +5.",
        "trap": "Positive EV can still lose in any one trial."
      },
      {
        "id": "math-7",
        "name": "Chip EV / cEV",
        "definition": "Expected value measured in tournament chips rather than prize money.",
        "example": "A play gains an average 300 chips in its model.",
        "trap": "More chip EV does not always mean more payout equity."
      },
      {
        "id": "math-8",
        "name": "Dollar EV / $EV",
        "definition": "Expected value expressed in money or tournament payout equity under a model.",
        "example": "A tournament call may gain chips but reduce expected prize value.",
        "trap": "Tournament chips do not have a fixed dollar exchange rate."
      },
      {
        "id": "math-9",
        "name": "Equity realization",
        "definition": "How effectively raw showdown equity becomes actual value through betting and position.",
        "example": "A speculative hand may fold before seeing a favorable river.",
        "trap": "Raw equity assumes a runout; real play can prevent realizing it."
      },
      {
        "id": "math-10",
        "name": "Rule of 2 and 4",
        "definition": "A rough shortcut: multiply clean outs by 2 for one card or 4 for two cards to come.",
        "example": "Eight outs suggests roughly 16% for one card or 32% for two.",
        "trap": "It is approximate and becomes less accurate with many outs."
      },
      {
        "id": "math-11",
        "name": "Break-even bluff frequency",
        "definition": "The minimum fold rate for a zero-equity bluff to break even in a simple one-bet model.",
        "example": "Risk 50 to win 100: need folds more than 50/(100+50), or 33.3%.",
        "trap": "Calling equity, raises and future streets change the model."
      },
      {
        "id": "math-12",
        "name": "Minimum defense frequency / MDF",
        "definition": "A simple benchmark of how often a range continues against a zero-equity bluff: pot divided by pot plus bet.",
        "example": "Facing 50 into 100 gives MDF 100/150 = 66.7%.",
        "trap": "It is not a universal command to call that often in every spot."
      },
      {
        "id": "math-13",
        "name": "Stack-to-pot ratio / SPR",
        "definition": "Effective remaining stack divided by pot size, usually measured at the start of a post-flop street.",
        "example": "Remaining effective stack 90 BB and pot 10 BB gives SPR 9.",
        "trap": "Use remaining stacks consistently, not starting stacks including money already in the pot."
      },
      {
        "id": "math-14",
        "name": "Variance",
        "definition": "Variation in outcomes around their expectation.",
        "example": "The same sound decision wins some trials and loses others.",
        "trap": "A short winning or losing stretch alone does not establish skill."
      },
      {
        "id": "math-15",
        "name": "Sample size",
        "definition": "The number of observations supporting an estimate.",
        "example": "Ten observed hands provide less evidence than thousands of comparable hands.",
        "trap": "More observations do not fix biased or non-comparable data."
      },
      {
        "id": "math-16",
        "name": "Monte Carlo simulation",
        "definition": "Estimating results by repeatedly sampling possible outcomes.",
        "example": "Poker Coach samples opponent combinations and random boards to estimate equity.",
        "trap": "Simulation results have sampling error and depend on their assumptions."
      }
    ],
    "demo": {
      "title": "The price of a call",
      "frames": [
        "Pot is 100 before the bet",
        "Opponent bets 50 · pot becomes 150",
        "Hero would call 50 · final pot 200",
        "Required equity: 50 / 200 = 25%"
      ]
    },
    "order": [
      "Find pot before your call",
      "Find your call cost",
      "Add call to get final pot",
      "Divide call cost by final pot"
    ],
    "orderPrompt": "Arrange this example in order."
  },
  {
    "id": "strategy",
    "title": "Post-flop actions & sizing",
    "subtitle": "Connect betting language to practical situations.",
    "icon": "→",
    "level": "Intermediate",
    "terms": [
      {
        "id": "strategy-1",
        "name": "Value bet",
        "definition": "A bet intended to earn calls from worse hands.",
        "example": "You bet a strong top pair expecting weaker pairs to call.",
        "trap": "Being ahead is not enough if only better hands will call."
      },
      {
        "id": "strategy-2",
        "name": "Bluff",
        "definition": "A bet or raise aimed at making better hands fold.",
        "example": "A missed draw bets the river to fold out a pair.",
        "trap": "A bluff is not defined solely by holding a weak hand."
      },
      {
        "id": "strategy-3",
        "name": "Semi-bluff",
        "definition": "An aggressive action with a hand that can improve when called.",
        "example": "A flush draw check-raises and can win by folds or by improving.",
        "trap": "The draw still may miss."
      },
      {
        "id": "strategy-4",
        "name": "Continuation bet / C-bet",
        "definition": "A bet by the previous street’s aggressor, commonly the pre-flop raiser on the flop.",
        "example": "You open pre-flop, get called, then bet the flop.",
        "trap": "A continuation bet need not be a bluff."
      },
      {
        "id": "strategy-5",
        "name": "Delayed c-bet",
        "definition": "A continuation bet made on a later street after checking the earlier opportunity.",
        "example": "The pre-flop raiser checks the flop, then bets the turn.",
        "trap": "The skipped street matters to the opponent’s possible range."
      },
      {
        "id": "strategy-6",
        "name": "Double barrel / Triple barrel",
        "definition": "Betting successive post-flop streets as the aggressor.",
        "example": "Flop and turn bets are a double barrel; add a river bet for three.",
        "trap": "Barreling can be for value or as a bluff."
      },
      {
        "id": "strategy-7",
        "name": "Probe bet",
        "definition": "A bet after the previous aggressor declined to continue on the preceding street.",
        "example": "BB calls pre-flop; flop checks through; BB bets turn.",
        "trap": "A probe is not the same as leading into an aggressor before they act."
      },
      {
        "id": "strategy-8",
        "name": "Donk bet / Lead",
        "definition": "A bet into the previous street’s aggressor before that aggressor acts.",
        "example": "BB calls an open, then leads the flop before the raiser acts.",
        "trap": "The traditional name is not proof the action is bad."
      },
      {
        "id": "strategy-9",
        "name": "Float",
        "definition": "Call with a plan to contest or take the pot on a later street, often when the caller is not currently strong.",
        "example": "You call a small flop bet with backdoor possibilities and may bet after a turn check.",
        "trap": "It is not a license to call without a coherent plan."
      },
      {
        "id": "strategy-10",
        "name": "Slowplay / Trap",
        "definition": "Play a strong hand passively to encourage action or disguise strength.",
        "example": "You check a set hoping an opponent bets.",
        "trap": "Giving free cards can let opponents improve."
      },
      {
        "id": "strategy-11",
        "name": "Protection / Equity denial",
        "definition": "Betting or raising to prevent opponents from freely realizing equity.",
        "example": "A pair bets and folds out two overcards that could improve.",
        "trap": "A protection motive does not automatically justify every size."
      },
      {
        "id": "strategy-12",
        "name": "Overbet",
        "definition": "A bet larger than the current pot.",
        "example": "Betting 150 into 100 is a 150% pot overbet.",
        "trap": "Large size alone does not identify value or bluff."
      },
      {
        "id": "strategy-13",
        "name": "Block bet",
        "definition": "A small bet, often out of position, intended in part to influence the price of continuing.",
        "example": "A player makes a small river bet with a medium-strength hand.",
        "trap": "An opponent may still raise; it does not cap what you can lose."
      },
      {
        "id": "strategy-14",
        "name": "Thin value",
        "definition": "A value bet targeting a relatively narrow set of worse calling hands.",
        "example": "A modest river bet seeks calls from a slightly weaker pair.",
        "trap": "Thin value differs from a bluff seeking folds from better hands."
      },
      {
        "id": "strategy-15",
        "name": "Bluff catcher",
        "definition": "A hand that beats plausible bluffs but usually loses to the value portion of a betting range.",
        "example": "A small pair considers calling a polarized river bet.",
        "trap": "A bluff catcher need not be strong in absolute hand rank."
      },
      {
        "id": "strategy-16",
        "name": "Bet sizing / Geometric sizing",
        "definition": "Choosing wager amounts; geometric sizing uses equal pot fractions across streets to grow toward an all-in.",
        "example": "Equal percentage bets can distribute stack commitment over turn and river.",
        "trap": "The right size depends on ranges, stacks and responses, not a universal multiple."
      }
    ],
    "demo": {
      "title": "A continuation bet",
      "frames": [
        "CO raises pre-flop",
        "BTN calls the raise",
        "Flop is dealt · CO is first to act",
        "CO bets · this is a flop continuation bet"
      ]
    },
    "order": [
      "CO open-raises",
      "BTN calls pre-flop",
      "Flop is dealt",
      "CO continuation-bets"
    ],
    "orderPrompt": "Arrange this example in order."
  },
  {
    "id": "players",
    "title": "Player styles & statistics",
    "subtitle": "Describe tendencies without treating labels as certainty.",
    "icon": "☻",
    "level": "Intermediate",
    "terms": [
      {
        "id": "players-1",
        "name": "Tight-aggressive / TAG",
        "definition": "A player who enters relatively selectively and often uses bets or raises with chosen hands.",
        "example": "A player folds many starting hands but often raises when entering.",
        "trap": "The label does not specify an exact range in every position."
      },
      {
        "id": "players-2",
        "name": "Loose-aggressive / LAG",
        "definition": "A player who enters relatively many hands and applies frequent betting pressure.",
        "example": "A player opens widely and re-raises more often than the table.",
        "trap": "Aggression is not the same as always bluffing."
      },
      {
        "id": "players-3",
        "name": "Tight-passive / TP",
        "definition": "A selective player who tends to check or call rather than raise.",
        "example": "Someone waits for good starting cards but rarely re-raises.",
        "trap": "A rare raise from this player may carry different information from a LAG raise."
      },
      {
        "id": "players-4",
        "name": "Loose-passive / LP",
        "definition": "A player who enters many pots and usually prefers calling to raising.",
        "example": "Someone limps or calls with a broad selection of hands.",
        "trap": "LP can mean late position elsewhere; read the context."
      },
      {
        "id": "players-5",
        "name": "Calling station",
        "definition": "Informal description of someone who calls too often and folds infrequently.",
        "example": "A player repeatedly calls several streets with weak pairs.",
        "trap": "It is a tendency, not a certainty that every bet gets called."
      },
      {
        "id": "players-6",
        "name": "Nit / Rock",
        "definition": "Informal labels for extremely selective players, often reluctant to take marginal spots.",
        "example": "A player plays very few hands over a meaningful sample.",
        "trap": "Do not infer a stable style from one quiet orbit."
      },
      {
        "id": "players-7",
        "name": "Maniac",
        "definition": "An informal label for unusually loose and highly aggressive play.",
        "example": "Someone repeatedly makes large bets with a very wide range.",
        "trap": "A highly aggressive player can still hold the nuts."
      },
      {
        "id": "players-8",
        "name": "Recreational player / Fish",
        "definition": "Recreational describes playing for enjoyment; fish is slang for a player perceived to make many mistakes.",
        "example": "A casual player joins a home tournament for fun.",
        "trap": "Do not equate recreation with lack of skill or use labels to insult players."
      },
      {
        "id": "players-9",
        "name": "Regular / Reg / Grinder",
        "definition": "A regular plays frequently; grinder often describes consistent, volume-oriented play.",
        "example": "You recognize a frequent player at the same games.",
        "trap": "Volume alone does not prove profitability."
      },
      {
        "id": "players-10",
        "name": "VPIP",
        "definition": "Percentage of hands in which a player voluntarily puts money into the pot pre-flop.",
        "example": "Limping, calling or raising counts; merely posting a forced blind does not.",
        "trap": "VPIP alone does not show aggression or post-flop skill."
      },
      {
        "id": "players-11",
        "name": "PFR",
        "definition": "Percentage of hands in which a player raises pre-flop.",
        "example": "A player raises pre-flop in 20 of 100 dealt hands: PFR 20%.",
        "trap": "Interpret alongside position, opportunities and sample size."
      },
      {
        "id": "players-12",
        "name": "3-bet percentage",
        "definition": "How often a player re-raises pre-flop when given a 3-bet opportunity.",
        "example": "Three 3-bets in 20 opportunities gives 15%.",
        "trap": "The denominator is opportunities, not necessarily all dealt hands."
      }
    ],
    "demo": {
      "title": "Observe actions, not stereotypes",
      "frames": [
        "Watch several comparable situations",
        "Record calls, raises and folds",
        "Count opportunities as well as actions",
        "Use tendencies as estimates, not certainty"
      ]
    },
    "order": [
      "Observe comparable hands",
      "Count relevant opportunities",
      "Calculate an observed frequency",
      "Interpret with sample-size limits"
    ],
    "orderPrompt": "Arrange this example in order."
  },
  {
    "id": "tournaments",
    "title": "Tournament life & payouts",
    "subtitle": "Learn entries, blind pressure, the bubble and ICM.",
    "icon": "♜",
    "level": "Tournament",
    "terms": [
      {
        "id": "tournaments-1",
        "name": "Buy-in / Entry fee",
        "definition": "The amount paid to enter, often split between prize-pool contribution and fees.",
        "example": "A 100+10 event contributes 100 to prizes and charges 10 in fees.",
        "trap": "The advertised total and prize-pool contribution may differ."
      },
      {
        "id": "tournaments-2",
        "name": "Rebuy / Re-entry",
        "definition": "A rebuy adds chips under event conditions; re-entry starts a new entry after elimination if permitted.",
        "example": "A rebuy period allows another stack; a re-entry event sells a new entry after a bust.",
        "trap": "Eligibility, seating and limits depend on the tournament rules."
      },
      {
        "id": "tournaments-3",
        "name": "Add-on",
        "definition": "An optional chip purchase offered under specific tournament conditions.",
        "example": "At a designated break, 50 buys 15,000 additional chips.",
        "trap": "An add-on is not automatically available in every tournament."
      },
      {
        "id": "tournaments-4",
        "name": "Blind level / Level duration",
        "definition": "A scheduled blind-and-ante setting and the time it remains in effect.",
        "example": "Level 5 is 400/800 for 20 minutes.",
        "trap": "Changing blinds changes stack depth in BB even without losing chips."
      },
      {
        "id": "tournaments-5",
        "name": "Late registration",
        "definition": "A period during which new entries may join after play begins.",
        "example": "An event accepts entries until the end of level 6.",
        "trap": "Late registration does not imply rebuy or re-entry is allowed."
      },
      {
        "id": "tournaments-6",
        "name": "Elimination / Bust",
        "definition": "Losing all tournament chips and leaving that entry.",
        "example": "Your last 8 BB loses an all-in and your entry ends.",
        "trap": "A permitted re-entry is a new entry, not continued life of the busted stack."
      },
      {
        "id": "tournaments-7",
        "name": "Bubble",
        "definition": "The stage immediately before the next payout threshold, especially before the first paid finish.",
        "example": "With 10 paid places and 11 players left, the event is on the money bubble.",
        "trap": "Pressure differs by stack size and payout structure."
      },
      {
        "id": "tournaments-8",
        "name": "In the money / ITM",
        "definition": "Reaching a finishing position that receives a payout.",
        "example": "You finish 8th in an event paying the top 10.",
        "trap": "Cashing does not necessarily recover all entries and expenses."
      },
      {
        "id": "tournaments-9",
        "name": "Pay jump / Laddering",
        "definition": "A pay jump increases the payout for a higher finish; laddering means surviving into a higher payout.",
        "example": "The payout rises from 200 for 6th to 300 for 5th.",
        "trap": "Survival is not the only consideration in tournament decisions."
      },
      {
        "id": "tournaments-10",
        "name": "Final table",
        "definition": "The last remaining table of a tournament.",
        "example": "The field reduces to the event’s final nine players.",
        "trap": "Final-table size is event-dependent."
      },
      {
        "id": "tournaments-11",
        "name": "ICM / Independent Chip Model",
        "definition": "A model estimating tournament payout equity from chip stacks and the payout schedule.",
        "example": "Two equal stacks can have equal model equity even if the players differ in skill.",
        "trap": "Basic ICM does not explicitly model skill, position or future blind timing."
      },
      {
        "id": "tournaments-12",
        "name": "Risk premium",
        "definition": "Extra equity a tournament call may require beyond the chip-EV threshold because losses and gains affect payout equity differently.",
        "example": "A marginal chip-profitable call can be unattractive near a large pay jump.",
        "trap": "The premium is situation-dependent, not a fixed percentage."
      },
      {
        "id": "tournaments-13",
        "name": "Covering / Covered",
        "definition": "Having more chips than an opponent, or fewer chips than them.",
        "example": "A 40 BB stack covers a 15 BB stack and can eliminate it.",
        "trap": "Covering someone does not guarantee winning the hand."
      },
      {
        "id": "tournaments-14",
        "name": "Short stack / Deep stack",
        "definition": "Relatively few or many chips measured against the blinds and relevant opponents.",
        "example": "10 BB is short compared with 100 BB.",
        "trap": "The labels are contextual, not formal universal cutoffs."
      },
      {
        "id": "tournaments-15",
        "name": "Chip leader / Average stack",
        "definition": "The largest stack, or total chips in play divided by remaining players.",
        "example": "100,000 chips among five players gives a 20,000 average.",
        "trap": "Average stack is not the median stack."
      },
      {
        "id": "tournaments-16",
        "name": "Hand-for-hand",
        "definition": "Tables synchronize hands near a payout threshold to reduce timing advantages.",
        "example": "Each table waits after finishing a hand until the others finish.",
        "trap": "It does not mean every player acts simultaneously."
      },
      {
        "id": "tournaments-17",
        "name": "Bounty / Progressive knockout",
        "definition": "A reward for eliminating an opponent; in a PKO, part of a bounty commonly increases the winner’s own bounty.",
        "example": "An elimination can pay an immediate reward and grow your future bounty.",
        "trap": "Exact bounty splits and eligibility depend on the event."
      },
      {
        "id": "tournaments-18",
        "name": "Satellite / Ticket",
        "definition": "A tournament awarding entry into another event, often with equal-value seats for several finishers.",
        "example": "Ten survivors each win the same main-event ticket.",
        "trap": "Equal seat prizes create different incentives from a normal top-heavy payout."
      }
    ],
    "demo": {
      "title": "Approaching the money",
      "frames": [
        "11 remain · 10 places pay",
        "Every remaining player is on the bubble",
        "One player is eliminated",
        "10 remain · the survivors are in the money"
      ]
    },
    "order": [
      "11 players remain",
      "One player is eliminated",
      "10 players remain",
      "All 10 receive at least a minimum payout"
    ],
    "orderPrompt": "An event pays 10 places. Arrange its bubble example in order."
  },
  {
    "id": "formats",
    "title": "Game formats & variants",
    "subtitle": "Recognize which rules change between games.",
    "icon": "▣",
    "level": "Foundation",
    "terms": [
      {
        "id": "formats-1",
        "name": "Cash game / Ring game",
        "definition": "A game where chips represent money and players can generally join or leave subject to house rules.",
        "example": "A 1/2 cash table keeps the same blinds while players come and go.",
        "trap": "Cash-game results differ from tournament finishing payouts."
      },
      {
        "id": "formats-2",
        "name": "Tournament / MTT",
        "definition": "An event with entries, scheduled structure and finishing payouts; an MTT uses multiple tables.",
        "example": "A field begins at many tables and consolidates as players bust.",
        "trap": "Tournament chips are not usually cashed out whenever you leave."
      },
      {
        "id": "formats-3",
        "name": "Sit & go / SNG",
        "definition": "A tournament that starts when its required number of players registers.",
        "example": "A nine-player SNG begins when all seats fill.",
        "trap": "A sit & go can have different speeds and payout structures."
      },
      {
        "id": "formats-4",
        "name": "Freezeout",
        "definition": "A tournament format without re-entry or rebuy after losing your stack.",
        "example": "Once eliminated, you cannot buy another entry in that event.",
        "trap": "Check the event description for any add-on or special conditions."
      },
      {
        "id": "formats-5",
        "name": "Turbo / Hyper-turbo",
        "definition": "Formats with faster blind escalation than a comparable regular event.",
        "example": "Short levels make stacks become shallow more quickly.",
        "trap": "There is no universal duration defining turbo across all rooms."
      },
      {
        "id": "formats-6",
        "name": "No-limit / NL",
        "definition": "A betting structure allowing a player to wager up to their remaining stack, subject to minimum rules.",
        "example": "You may bet 5 BB or shove 40 BB when legal.",
        "trap": "No-limit does not remove minimum-raise rules."
      },
      {
        "id": "formats-7",
        "name": "Pot-limit / PL",
        "definition": "A betting structure limiting the maximum bet or raise according to the current pot and call amount.",
        "example": "Pot-limit Omaha uses a pot-based maximum rather than any all-in size.",
        "trap": "A pot-sized raise calculation includes the amount needed to call."
      },
      {
        "id": "formats-8",
        "name": "Fixed-limit / Limit",
        "definition": "A betting structure with prescribed bet increments, often increasing on later streets.",
        "example": "A limit game uses one increment on flop and a larger one on turn.",
        "trap": "Raise caps and increments depend on the game’s rules."
      },
      {
        "id": "formats-9",
        "name": "Texas Hold’em",
        "definition": "Each player gets two hole cards and shares five community cards, choosing the best five-card hand.",
        "example": "You can use zero, one or two hole cards.",
        "trap": "You are not required to use both hole cards."
      },
      {
        "id": "formats-10",
        "name": "Omaha / PLO",
        "definition": "Players commonly receive four hole cards and must use exactly two with exactly three board cards; PLO is pot-limit Omaha.",
        "example": "One ace of a suit alone cannot make an Omaha flush on a four-flush board.",
        "trap": "Variants with five or six hole cards also exist; exactly-two usage still matters."
      },
      {
        "id": "formats-11",
        "name": "Short deck",
        "definition": "A variant usually played with cards below six removed, with hand rankings and other rules varying by operator.",
        "example": "The deck commonly contains 36 cards.",
        "trap": "Do not apply standard Hold’em rankings without checking the variant rules."
      },
      {
        "id": "formats-12",
        "name": "Stud / Draw / Hi-lo",
        "definition": "Stud deals individual exposed and hidden cards; draw allows card replacement; hi-lo splits eligible high and low awards.",
        "example": "Seven-card stud is not played with a shared five-card board.",
        "trap": "Low qualifiers and hand construction differ across variants."
      }
    ],
    "demo": {
      "title": "Hold’em and Omaha differ",
      "frames": [
        "Hold’em deals two private cards",
        "Hold’em uses zero, one or two of them",
        "Standard Omaha deals four private cards",
        "Omaha requires exactly two plus three from board"
      ]
    },
    "order": [
      "Deal private cards",
      "Complete pre-flop betting",
      "Deal the flop",
      "Complete flop betting"
    ],
    "orderPrompt": "Arrange this example in order."
  },
  {
    "id": "rules",
    "title": "Live table rules & etiquette",
    "subtitle": "Avoid common misunderstandings at a real table.",
    "icon": "⚑",
    "level": "Live play",
    "terms": [
      {
        "id": "rules-1",
        "name": "Table stakes",
        "definition": "Only chips properly in play for a hand can be wagered in that hand.",
        "example": "You cannot pull extra cash from a pocket to cover a bet mid-hand.",
        "trap": "A short stack can still contest the portion it matches."
      },
      {
        "id": "rules-2",
        "name": "Main pot / Side pot",
        "definition": "The main pot includes amounts matched by all eligible contributors; side pots contain additional matched contributions.",
        "example": "A contributes 10, B 30 and C 30: main pot 30, side pot 40.",
        "trap": "A can win the main pot but not the side pot it did not fund."
      },
      {
        "id": "rules-3",
        "name": "Split pot / Chop",
        "definition": "A pot divided between tied eligible winners, or informally an agreed split where permitted.",
        "example": "Both players use the same best five cards and split the pot.",
        "trap": "Odd chips follow the applicable rules; not every split is exactly equal."
      },
      {
        "id": "rules-4",
        "name": "Uncalled bet",
        "definition": "The portion of a wager no opponent matches, which is returned to its bettor.",
        "example": "You bet 50 and the only opponent can call 20: excess 30 returns to you.",
        "trap": "The uncalled excess is not part of your winnings from the opponent."
      },
      {
        "id": "rules-5",
        "name": "Muck",
        "definition": "The pile of discarded cards, or the act of discarding a hand.",
        "example": "A player folds face down into the muck.",
        "trap": "Whether a disputed hand remains live requires a floor ruling, not guesswork."
      },
      {
        "id": "rules-6",
        "name": "Burn card",
        "definition": "A card discarded by the dealer before dealing community cards according to procedure.",
        "example": "The dealer burns before the flop, turn and river.",
        "trap": "Burn cards are not additional community cards."
      },
      {
        "id": "rules-7",
        "name": "String bet / String raise",
        "definition": "An improperly staged wager made in multiple motions without a valid prior declaration.",
        "example": "A player pushes call chips then returns for raising chips without first declaring raise.",
        "trap": "Exact handling follows the room’s rules and the dealer or floor ruling."
      },
      {
        "id": "rules-8",
        "name": "Verbal declaration",
        "definition": "A spoken action that can be binding when made in turn under the applicable rules.",
        "example": "Saying raise clearly before moving chips communicates intent.",
        "trap": "Casual ambiguous speech can create disputes; use clear standard terms."
      },
      {
        "id": "rules-9",
        "name": "One-chip rule",
        "definition": "Under common tournament rules, silently placing one oversized chip when facing a bet is treated as a call.",
        "example": "Facing 200, tossing a single 1,000 chip without saying raise is usually a call.",
        "trap": "An announced raise and other situations can change the ruling."
      },
      {
        "id": "rules-10",
        "name": "Action out of turn",
        "definition": "Acting before the correct turn in the betting order.",
        "example": "BTN folds before CO has acted.",
        "trap": "It can reveal information or be binding under some circumstances; call the floor."
      },
      {
        "id": "rules-11",
        "name": "Reopening action",
        "definition": "Restoring a player’s right to raise after they have already acted, governed by full-raise rules.",
        "example": "In no-limit, a short all-in increase alone may not reopen raising for a prior actor.",
        "trap": "Multiple short all-ins and limit games require careful rule-specific treatment."
      },
      {
        "id": "rules-12",
        "name": "Show one, show all",
        "definition": "An information-access principle under which exposed cards shown to one player may need to be shown to others.",
        "example": "A folded hand is privately flashed to a neighbor and the table requests equal information.",
        "trap": "It does not mean voluntarily showing one card always forces disclosure of the other."
      },
      {
        "id": "rules-13",
        "name": "One player to a hand",
        "definition": "Players must make their own decisions without outside help during a live hand.",
        "example": "A spectator should not tell a player whether to call.",
        "trap": "Discuss strategy after the hand, not while influencing an active decision."
      },
      {
        "id": "rules-14",
        "name": "Angle shooting / Collusion",
        "definition": "Angle shooting exploits ambiguity or etiquette; collusion is coordinated unfair play between participants.",
        "example": "Secretly sharing live hole-card information is collusion.",
        "trap": "Do not assume questionable behavior is permitted because it exploits a technicality."
      }
    ],
    "demo": {
      "title": "Building a side pot",
      "frames": [
        "A has 10 · B and C have 30 each",
        "All three commit their stacks",
        "Main pot: 10 from each player = 30",
        "Side pot: B and C add 20 each = 40",
        "A contests only 30 · B and C contest both pots"
      ]
    },
    "order": [
      "Identify each contribution",
      "Build the pot matched by all",
      "Build additional side pots",
      "Award each pot to eligible winners"
    ],
    "orderPrompt": "Arrange this example in order."
  },
  {
    "id": "mindset",
    "title": "Results, review & mindset",
    "subtitle": "Separate learning quality from short-term outcomes.",
    "icon": "✦",
    "level": "Study habits",
    "terms": [
      {
        "id": "mindset-1",
        "name": "Bankroll",
        "definition": "Money specifically allocated to poker and tracked separately from other spending.",
        "example": "A player records a dedicated poker budget.",
        "trap": "A bankroll is not the same as the chips currently on the table."
      },
      {
        "id": "mindset-2",
        "name": "Bankroll management",
        "definition": "Choosing participation and stakes with regard to the funds allocated and potential swings.",
        "example": "A player reduces stakes after a large drawdown.",
        "trap": "No fixed buy-in count guarantees safety or profitability."
      },
      {
        "id": "mindset-3",
        "name": "Tilt",
        "definition": "Emotion-driven decision changes that move play away from a considered plan.",
        "example": "After a bad beat, a player begins making impulsive calls.",
        "trap": "Tilt can be quiet and passive as well as visibly angry."
      },
      {
        "id": "mindset-4",
        "name": "Bad beat",
        "definition": "An informal description of losing after being a strong favorite at some point.",
        "example": "A strong favorite loses when an unlikely river arrives.",
        "trap": "A bad outcome does not by itself prove a bad decision."
      },
      {
        "id": "mindset-5",
        "name": "Cooler",
        "definition": "A situation where very strong hands collide and substantial losses may be hard to avoid under reasonable play.",
        "example": "A set runs into a higher set.",
        "trap": "Calling something a cooler should not replace reviewing the actual decisions."
      },
      {
        "id": "mindset-6",
        "name": "Results-oriented thinking",
        "definition": "Judging a decision mainly by whether this particular outcome won or lost.",
        "example": "A poor call wins once and is incorrectly treated as proof it was good.",
        "trap": "Evaluate the information and expected outcomes available at decision time."
      },
      {
        "id": "mindset-7",
        "name": "Leak",
        "definition": "A recurring decision pattern that loses value.",
        "example": "Calling too many large river bets without considering ranges is a possible leak.",
        "trap": "Identify patterns from evidence, not one isolated hand."
      },
      {
        "id": "mindset-8",
        "name": "Hand history / Review",
        "definition": "A record of cards, stacks, actions and sizes used to revisit a decision.",
        "example": "Save positions, effective stacks and every bet before analyzing a hand.",
        "trap": "Missing sizes or action order can change the conclusion."
      },
      {
        "id": "mindset-9",
        "name": "Win rate / ROI",
        "definition": "Win rate measures profit per unit of play; ROI measures net profit divided by investment.",
        "example": "Total buy-ins 1,000 and returns 1,200 gives net 200 and ROI 20%.",
        "trap": "Fees and expenses affect the figure; small samples are noisy."
      },
      {
        "id": "mindset-10",
        "name": "Study confidence / Calibration",
        "definition": "Comparing how certain you felt with how well your answers or estimates hold up.",
        "example": "Mark an answer unsure, review it, then test it again later.",
        "trap": "High confidence alone is not evidence of correctness."
      }
    ],
    "demo": {
      "title": "A useful hand review",
      "frames": [
        "Record the situation before judging the result",
        "Write your range assumptions and reasoning",
        "Compare alternative decisions",
        "Choose one lesson to revisit next session"
      ]
    },
    "order": [
      "Record the hand",
      "Review the reasoning",
      "Identify a recurring leak",
      "Practice that situation"
    ],
    "orderPrompt": "Arrange this example in order."
  },
  {
    "id": "advanced",
    "title": "Advanced strategy language",
    "subtitle": "Understand theory terms and their practical limits.",
    "icon": "∞",
    "level": "Advanced",
    "terms": [
      {
        "id": "advanced-1",
        "name": "Game theory optimal / GTO",
        "definition": "An equilibrium-based strategy concept designed to resist profitable counter-strategies within a specified model.",
        "example": "A solver studies actions under fixed game assumptions.",
        "trap": "A chart called GTO is not automatically optimal for every real game."
      },
      {
        "id": "advanced-2",
        "name": "Exploitative play",
        "definition": "Adjusting strategy to gain from an opponent’s specific departures from sound play.",
        "example": "Bluff less against an opponent who demonstrably calls too often.",
        "trap": "The adjustment relies on an accurate read and can itself be countered."
      },
      {
        "id": "advanced-3",
        "name": "Balanced range",
        "definition": "A range containing action types in proportions that make it difficult to exploit in the relevant model.",
        "example": "A river betting range includes both value hands and bluffs.",
        "trap": "Balanced does not mean 50% value and 50% bluffs everywhere."
      },
      {
        "id": "advanced-4",
        "name": "Mixed strategy",
        "definition": "Using more than one action with the same hand at specified frequencies.",
        "example": "A model raises a hand some of the time and calls it the rest.",
        "trap": "Mixing is not random indecision without a reason."
      },
      {
        "id": "advanced-5",
        "name": "Solver",
        "definition": "Software that approximates or computes strategies for a defined game model.",
        "example": "Inputs specify stacks, ranges and allowed bet sizes.",
        "trap": "Outputs inherit the assumptions, abstractions and precision limits of the model."
      },
      {
        "id": "advanced-6",
        "name": "Node locking",
        "definition": "Constraining part of an opponent strategy in a solver to explore responses to a hypothesized tendency.",
        "example": "Lock a node to over-call and examine how responses change.",
        "trap": "A node-locked result depends on the accuracy of the imposed behavior."
      },
      {
        "id": "advanced-7",
        "name": "Indifference",
        "definition": "A model condition where two available actions have equal expected value.",
        "example": "A particular bluff catcher is indifferent between calling and folding at equilibrium.",
        "trap": "Indifference is about EV, not feeling uncertain."
      },
      {
        "id": "advanced-8",
        "name": "Nash equilibrium",
        "definition": "A strategy profile where no player can improve their expected result by changing alone while others hold their strategies fixed.",
        "example": "A simplified push-fold game can have an equilibrium solution.",
        "trap": "It is not a guarantee of winning each hand or maximizing against every mistake."
      },
      {
        "id": "advanced-9",
        "name": "Push-fold",
        "definition": "A simplified short-stack model in which the initial choice is all-in or fold.",
        "example": "A drill limits a 10 BB opening decision to shove or fold.",
        "trap": "Real play can contain additional legal and useful actions."
      },
      {
        "id": "advanced-10",
        "name": "Commitment / Pot-committed",
        "definition": "Informal language for a situation where the remaining price and equity may make folding unattractive.",
        "example": "A large pot and small remaining call can produce favorable pot odds.",
        "trap": "Past investment alone is not a reason to call; sunk costs are already spent."
      },
      {
        "id": "advanced-11",
        "name": "Multiway pot",
        "definition": "A pot contested by more than two players.",
        "example": "Three players see a flop after an open and two calls.",
        "trap": "Heads-up equity and strategy cannot simply be reused unchanged."
      },
      {
        "id": "advanced-12",
        "name": "Showdown value",
        "definition": "A hand’s ability to win by reaching showdown without needing to make better hands fold.",
        "example": "A medium pair may prefer checking over turning itself into a bluff.",
        "trap": "Having showdown value does not mean you beat every calling range."
      }
    ],
    "demo": {
      "title": "Model and reality",
      "frames": [
        "Specify stacks, ranges and allowed sizes",
        "Analyze the model’s possible strategies",
        "Compare assumptions with the actual game",
        "Use the result with its limitations in mind"
      ]
    },
    "order": [
      "Specify the game model",
      "Compute a strategy",
      "Inspect assumptions and limits",
      "Compare with the actual situation"
    ],
    "orderPrompt": "Arrange this example in order."
  }
];const api={categories};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.PokerTerms=api;})(typeof globalThis!=="undefined"?globalThis:this);

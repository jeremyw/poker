// config.js - Constants, layout coordinates, seat positions, colors

const CONFIG = {
    WIDTH: 1280,
    HEIGHT: 720,

    // Table
    TABLE: {
        cx: 640,
        cy: 310,
        rx: 360,
        ry: 180,
        feltColor: '#1a5c2a',
        borderColor: '#3d2b1f',
        borderWidth: 18,
        trimColor: '#c8a84e',
        trimWidth: 2,
    },

    // Card dimensions - larger for visibility
    CARD: {
        width: 80,
        height: 112,
        gap: 8,
    },

    // Chip display
    CHIP: {
        size: 28,
        stackOffset: 3,
    },

    // Seat positions around the table (7 players)
    SEATS: [
        // Seat 0 - You (bottom center)
        {
            x: 640, y: 590,
            cardX: 555, cardY: 420,
            chipX: 520, chipY: 390,
            charX: 760, charY: 480,
            emoteX: 760, emoteY: 410,
            nameY: 640,
            labelAlign: 'center',
            cardAngle: 0,
            cardSpread: 12,
        },
        // Seat 1 - (bottom-left)
        {
            x: 310, y: 510,
            cardX: 310, cardY: 400,
            chipX: 400, chipY: 380,
            charX: 210, charY: 430,
            emoteX: 210, emoteY: 360,
            nameY: 560,
            labelAlign: 'center',
            cardAngle: 0.2,
            cardSpread: 8,
        },
        // Seat 2 - (left)
        {
            x: 130, y: 300,
            cardX: 195, cardY: 240,
            chipX: 290, chipY: 280,
            charX: 110, charY: 230,
            emoteX: 110, emoteY: 160,
            nameY: 360,
            labelAlign: 'center',
            cardAngle: 0.3,
            cardSpread: 8,
        },
        // Seat 3 - (top-left)
        {
            x: 370, y: 100,
            cardX: 360, cardY: 160,
            chipX: 400, chipY: 240,
            charX: 290, charY: 70,
            emoteX: 290, emoteY: 10,
            nameY: 118,
            labelAlign: 'center',
            cardAngle: 0.15,
            cardSpread: 8,
        },
        // Seat 4 - (top-right)
        {
            x: 910, y: 100,
            cardX: 840, cardY: 160,
            chipX: 860, chipY: 240,
            charX: 980, charY: 70,
            emoteX: 980, emoteY: 10,
            nameY: 118,
            labelAlign: 'center',
            cardAngle: -0.15,
            cardSpread: 8,
        },
        // Seat 5 - (right)
        {
            x: 1150, y: 300,
            cardX: 1040, cardY: 240,
            chipX: 970, chipY: 280,
            charX: 1160, charY: 230,
            emoteX: 1160, emoteY: 160,
            nameY: 360,
            labelAlign: 'center',
            cardAngle: -0.3,
            cardSpread: 8,
        },
        // Seat 6 - (bottom-right)
        {
            x: 970, y: 510,
            cardX: 900, cardY: 400,
            chipX: 870, chipY: 380,
            charX: 1060, charY: 430,
            emoteX: 1060, emoteY: 360,
            nameY: 560,
            labelAlign: 'center',
            cardAngle: -0.2,
            cardSpread: 8,
        },
    ],

    // Community cards position (center of table)
    COMMUNITY: {
        x: 390,  // leftmost card x
        y: 270,
        gap: 10,
    },

    // Pot display
    POT: {
        x: 640,
        y: 230,
        chipX: 640,
        chipY: 210,
    },

    // Dealer button
    DEALER_BUTTON: {
        radius: 12,
        color: '#f0d060',
        textColor: '#333',
    },

    // Dealer button offsets from seat center
    DEALER_OFFSETS: [
        { x: -70, y: -60 },
        { x: 50, y: -40 },
        { x: 60, y: -20 },
        { x: 40, y: 35 },
        { x: -40, y: 35 },
        { x: -60, y: -20 },
        { x: -50, y: -40 },
    ],

    // Colors
    COLORS: {
        background: '#0d0d0d',
        spotlightCenter: 'rgba(255, 220, 150, 0.08)',
        spotlightEdge: 'rgba(0, 0, 0, 0)',
        vignette: 'rgba(0, 0, 0, 0.6)',
        text: '#e8e0d0',
        textDim: '#998877',
        textBright: '#fff8e0',
        gold: '#c8a84e',
        red: '#cc4444',
        green: '#44aa44',
        blue: '#4488cc',
    },

    // Character sprite prefixes
    CHARACTERS: {
        malePerson: 'character_malePerson',
        maleAdventurer: 'character_maleAdventurer',
        femalePerson: 'character_femalePerson',
        femaleAdventurer: 'character_femaleAdventurer',
        robot: 'character_robot',
        zombie: 'character_zombie',
    },

    // Character labels for selection screen
    CHARACTER_LABELS: {
        malePerson: 'Guy',
        maleAdventurer: 'Adventurer',
        femalePerson: 'Gal',
        femaleAdventurer: 'Explorer',
        robot: 'Robot',
        zombie: 'Zombie',
    },

    // Character scale
    CHARACTER_SCALE: 0.50,

    // Emote display
    EMOTE: {
        scale: 0.6,
        holdTime: 2000,
        fadeTime: 500,
    },

    // Animation timing
    ANIM: {
        dealCard: 400,
        flipCard: 300,
        chipSlide: 350,
        aiThinkMin: 800,
        aiThinkMax: 2000,
        phaseBanner: 1200,
        handDelay: 2000,
        showdownDelay: 1500,
    },

    // Smoke particles - improved atmospheric settings
    SMOKE: {
        count: 18,
        minOpacity: 0.02,
        maxOpacity: 0.07,
        minLife: 10000,
        maxLife: 20000,
        minSize: 80,
        maxSize: 220,
        driftX: 0.15,
        driftY: -0.08,
        // Concentrated around table edges for atmosphere
        spawnMinX: -50,
        spawnMaxX: 1330,
        spawnMinY: 80,
        spawnMaxY: 550,
    },

    // Game settings
    GAME: {
        startingChips: 1000,
        smallBlind: 5,
        bigBlind: 10,
        blindIncreaseHands: 20,
    },

    // Chip denominations and their colors
    CHIP_DENOMS: [
        { value: 1, color: 'chipWhite', label: '$1' },
        { value: 5, color: 'chipRedWhite', label: '$5' },
        { value: 10, color: 'chipBlue', label: '$10' },
        { value: 25, color: 'chipGreen', label: '$25' },
        { value: 100, color: 'chipBlackWhite', label: '$100' },
    ],

    // Player definitions (seat 0 character set dynamically from selection)
    PLAYERS: [
        { name: 'You', character: 'malePerson', isHuman: true },
        { name: 'Grim', character: 'zombie', isHuman: false, personality: 'maniac' },
        { name: 'Rocky', character: 'maleAdventurer', isHuman: false, personality: 'aggressive' },
        { name: 'Nana', character: 'femalePerson', isHuman: false, personality: 'cautious' },
        { name: 'Blitz', character: 'robot', isHuman: false, personality: 'bluffer' },
        { name: 'Sage', character: 'femaleAdventurer', isHuman: false, personality: 'tightAggressive' },
        { name: 'Vex', character: 'malePerson', isHuman: false, personality: 'trapper' },
    ],
};

// Card suits and ranks
const SUITS = ['clubs', 'diamonds', 'hearts', 'spades'];
const RANKS = ['02', '03', '04', '05', '06', '07', '08', '09', '10', 'J', 'Q', 'K', 'A'];
const RANK_VALUES = {
    '02': 2, '03': 3, '04': 4, '05': 5, '06': 6, '07': 7,
    '08': 8, '09': 9, '10': 10, 'J': 11, 'Q': 12, 'K': 13, 'A': 14,
};

// Hand rankings
const HAND_RANK = {
    HIGH_CARD: 0,
    PAIR: 1,
    TWO_PAIR: 2,
    THREE_OF_A_KIND: 3,
    STRAIGHT: 4,
    FLUSH: 5,
    FULL_HOUSE: 6,
    FOUR_OF_A_KIND: 7,
    STRAIGHT_FLUSH: 8,
    ROYAL_FLUSH: 9,
};

const HAND_NAMES = [
    'High Card', 'Pair', 'Two Pair', 'Three of a Kind',
    'Straight', 'Flush', 'Full House', 'Four of a Kind',
    'Straight Flush', 'Royal Flush',
];

// Poses we use for characters
const CHAR_POSES = ['idle', 'think', 'cheer0', 'cheer1', 'hurt', 'talk', 'duck', 'hold', 'side'];

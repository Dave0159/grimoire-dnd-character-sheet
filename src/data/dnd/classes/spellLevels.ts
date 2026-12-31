/**
 * Spell level by spell name for the built-in spell list (PHB 2024 + Xanathar's Guide).
 * Generated from src/data/phb-spells.json and src/data/xge-spells.json. The builder uses it to
 * place always-prepared subclass spells (domain, oath, patron, origin spells) at the right
 * spell level without loading the full spell list.
 */

const SPELL_LEVELS: Record<string, number> = {
  "abidalzimshorridwilting": 8, "absorbelements": 1, "acidarrow": 2, "acidsplash": 0, "aganazzarsscorcher": 2,
  "aid": 2, "alarm": 1, "alterself": 2, "animalfriendship": 1, "animalmessenger": 2, "animalshapes": 8,
  "animatedead": 3, "animateobjects": 5, "antilifeshell": 5, "antimagicfield": 8, "antipathysympathy": 8,
  "arcaneeye": 4, "arcanehand": 5, "arcanelock": 2, "arcanesword": 7, "arcanistsmagicaura": 2,
  "astralprojection": 9, "augury": 2, "auraoflife": 4, "awaken": 5, "bane": 1, "banishment": 4, "barkskin": 2,
  "beaconofhope": 3, "beastbond": 1, "befuddlement": 8, "bestowcurse": 3, "blacktentacles": 4,
  "bladebarrier": 6, "bless": 1, "blight": 4, "blindnessdeafness": 2, "blink": 3, "blur": 2,
  "bonesoftheearth": 6, "burninghands": 1, "calllightning": 3, "calmemotions": 2, "catapult": 1, "catnap": 3,
  "causefear": 1, "ceremony": 1, "chainlightning": 6, "chaosbolt": 1, "charmmonster": 4, "charmperson": 1,
  "chilltouch": 0, "chromaticorb": 1, "circleofdeath": 6, "clairvoyance": 3, "clone": 8, "cloudkill": 5,
  "colorspray": 1, "command": 1, "commune": 5, "communewithnature": 5, "comprehendlanguages": 1,
  "compulsion": 4, "coneofcold": 5, "confusion": 4, "conjureanimals": 3, "conjurecelestial": 7,
  "conjureelemental": 5, "conjurefey": 6, "conjureminorelementals": 4, "conjurewoodlandbeings": 4,
  "contactotherplane": 5, "contagion": 5, "contingency": 6, "continualflame": 2, "controlflames": 0,
  "controlwater": 4, "controlweather": 8, "controlwinds": 5, "counterspell": 3, "createbonfire": 0,
  "createfoodandwater": 3, "createhomunculus": 6, "createordestroywater": 1, "createundead": 6, "creation": 5,
  "crownofstars": 7, "curewounds": 1, "dancinglights": 0, "dansemacabre": 5, "darkness": 2, "darkvision": 2,
  "dawn": 5, "daylight": 3, "deathward": 4, "delayedblastfireball": 7, "demiplane": 8, "detectevilandgood": 1,
  "detectmagic": 1, "detectpoisonanddisease": 1, "detectthoughts": 2, "dimensiondoor": 4, "disguiseself": 1,
  "disintegrate": 6, "dispelevilandgood": 5, "dispelmagic": 3, "dissonantwhispers": 1, "divination": 4,
  "divinefavor": 1, "divinesmite": 1, "divineword": 7, "dominatebeast": 4, "dominatemonster": 8,
  "dominateperson": 5, "dragonsbreath": 2, "dream": 5, "druidcraft": 0, "druidgrove": 6, "dustdevil": 2,
  "earthbind": 2, "earthquake": 8, "earthtremor": 1, "eldritchblast": 0, "elementalbane": 4, "elementalism": 0,
  "enemiesabound": 3, "enervation": 5, "enhanceability": 2, "enlargereduce": 2, "ensnaringstrike": 1,
  "entangle": 1, "enthrall": 2, "eruptingearth": 3, "etherealness": 7, "expeditiousretreat": 1, "eyebite": 6,
  "fabricate": 4, "faeriefire": 1, "faithfulhound": 4, "falselife": 1, "farstep": 5, "fear": 3,
  "featherfall": 1, "findfamiliar": 1, "findgreatersteed": 4, "findsteed": 2, "findthepath": 6, "findtraps": 2,
  "fingerofdeath": 7, "fireball": 3, "firebolt": 0, "fireshield": 4, "firestorm": 7, "flamearrows": 3,
  "flameblade": 2, "flamestrike": 5, "flamingsphere": 2, "fleshtostone": 6, "floatingdisk": 1, "fly": 3,
  "fogcloud": 1, "forbiddance": 6, "forcecage": 7, "foresight": 9, "freedomofmovement": 4, "freezingsphere": 6,
  "frostbite": 0, "gaseousform": 3, "gate": 9, "geas": 5, "gentlerepose": 2, "giantinsect": 4, "glibness": 8,
  "globeofinvulnerability": 6, "glyphofwarding": 3, "goodberry": 1, "grease": 1, "greaterinvisibility": 4,
  "greaterrestoration": 5, "guardianoffaith": 4, "guardianofnature": 4, "guardsandwards": 6, "guidance": 0,
  "guidingbolt": 1, "gust": 0, "gustofwind": 2, "hallow": 5, "hallucinatoryterrain": 4, "harm": 6, "haste": 3,
  "heal": 6, "healingspirit": 2, "healingword": 1, "heatmetal": 2, "hellishrebuke": 1, "heroesfeast": 6,
  "heroism": 1, "hex": 1, "hideouslaughter": 1, "holdmonster": 5, "holdperson": 2, "holyaura": 8,
  "holyweapon": 5, "huntersmark": 1, "hypnoticpattern": 3, "iceknife": 1, "icestorm": 4, "identify": 1,
  "illusorydragon": 8, "illusoryscript": 1, "immolation": 5, "imprisonment": 9, "incendiarycloud": 8,
  "infernalcalling": 5, "infestation": 0, "inflictwounds": 1, "insectplague": 5, "instantsummons": 6,
  "investitureofflame": 6, "investitureofice": 6, "investitureofstone": 6, "investitureofwind": 6,
  "invisibility": 2, "invulnerability": 9, "irresistibledance": 6, "jump": 1, "knock": 2, "legendlore": 5,
  "lesserrestoration": 2, "levitate": 2, "lifetransference": 3, "light": 0, "lightningbolt": 3,
  "locateanimalsorplants": 2, "locatecreature": 4, "locateobject": 2, "longstrider": 1, "maddeningdarkness": 8,
  "maelstrom": 5, "magearmor": 1, "magehand": 0, "magiccircle": 3, "magicjar": 6, "magicmissile": 1,
  "magicmouth": 2, "magicstone": 0, "magicweapon": 2, "magnificentmansion": 7, "majorimage": 3,
  "masscurewounds": 5, "massheal": 9, "masshealingword": 3, "masspolymorph": 9, "masssuggestion": 6,
  "maximiliansearthengrasp": 2, "maze": 8, "meldintostone": 3, "melfsminutemeteors": 3, "mending": 0,
  "mentalprison": 6, "message": 0, "meteorswarm": 9, "mightyfortress": 8, "mindblank": 8, "mindspike": 2,
  "minorillusion": 0, "miragearcane": 7, "mirrorimage": 2, "mislead": 5, "mistystep": 2, "modifymemory": 5,
  "moldearth": 0, "moonbeam": 2, "moveearth": 6, "negativeenergyflood": 5, "nondetection": 3, "passwall": 5,
  "passwithouttrace": 2, "phantasmalforce": 2, "phantasmalkiller": 4, "phantomsteed": 3, "planarally": 6,
  "planarbinding": 5, "planeshift": 7, "plantgrowth": 3, "poisonspray": 0, "polymorph": 4, "powerwordheal": 9,
  "powerwordkill": 9, "powerwordpain": 7, "powerwordstun": 8, "prayerofhealing": 2, "prestidigitation": 0,
  "primalsavagery": 0, "primordialward": 6, "prismaticspray": 7, "prismaticwall": 9, "privatesanctum": 4,
  "produceflame": 0, "programmedillusion": 6, "projectimage": 7, "protectionfromenergy": 3,
  "protectionfromevilandgood": 1, "protectionfrompoison": 2, "psychicscream": 9, "purifyfoodanddrink": 1,
  "pyrotechnics": 2, "raisedead": 5, "rayofenfeeblement": 2, "rayoffrost": 0, "rayofsickness": 1,
  "regenerate": 7, "reincarnate": 5, "removecurse": 3, "resilientsphere": 4, "resistance": 0,
  "resurrection": 7, "reversegravity": 7, "revivify": 3, "ropetrick": 2, "sacredflame": 0, "sanctuary": 1,
  "scatter": 6, "scorchingray": 2, "scrying": 5, "searingsmite": 1, "secretchest": 4, "seeinvisibility": 2,
  "seeming": 5, "sending": 3, "sequester": 7, "shadowblade": 2, "shadowofmoil": 4, "shapechange": 9,
  "shapewater": 0, "shatter": 2, "shield": 1, "shieldoffaith": 1, "shillelagh": 0, "shiningsmite": 2,
  "shockinggrasp": 0, "sickeningradiance": 4, "silence": 2, "silentimage": 1, "simulacrum": 7,
  "skillempowerment": 5, "skywrite": 2, "sleep": 1, "sleetstorm": 3, "slow": 3, "snare": 1,
  "snillocssnowballswarm": 2, "sorcerousburst": 0, "soulcage": 6, "sparethedying": 0, "speakwithanimals": 1,
  "speakwithdead": 3, "speakwithplants": 3, "spiderclimb": 2, "spikegrowth": 2, "spiritguardians": 3,
  "spiritualweapon": 2, "starrywisp": 0, "steelwindstrike": 5, "stinkingcloud": 3, "stoneshape": 4,
  "stoneskin": 4, "stormofvengeance": 9, "stormsphere": 4, "suggestion": 2, "summondragon": 5,
  "summongreaterdemon": 4, "summonlesserdemons": 3, "sunbeam": 6, "sunburst": 8, "symbol": 7,
  "synapticstatic": 5, "telekinesis": 5, "telepathicbond": 5, "teleport": 7, "teleportationcircle": 5,
  "templeofthegods": 7, "tenserstransformation": 6, "thaumaturgy": 0, "thunderclap": 0, "thunderstep": 3,
  "thunderwave": 1, "tidalwave": 3, "timestop": 9, "tinyhut": 3, "tinyservant": 3, "tollthedead": 0,
  "tongues": 3, "transmuterock": 5, "transportviaplants": 6, "treestride": 5, "truepolymorph": 9,
  "trueresurrection": 9, "trueseeing": 6, "truestrike": 0, "tsunami": 8, "unseenservant": 1,
  "vampirictouch": 3, "viciousmockery": 0, "vitriolicsphere": 4, "walloffire": 4, "wallofforce": 5,
  "wallofice": 6, "walloflight": 5, "wallofsand": 3, "wallofstone": 5, "wallofthorns": 6, "wallofwater": 3,
  "wardingbond": 2, "wardingwind": 2, "waterbreathing": 3, "waterwalk": 3, "waterysphere": 4, "web": 2,
  "weird": 9, "whirlwind": 7, "windwalk": 6, "windwall": 3, "wish": 9, "wordofradiance": 0, "wordofrecall": 6,
  "wrathofnature": 5, "zephyrstrike": 1, "zoneoftruth": 2,
};

function canonical(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Spell level for a spell name, or null when the name is not in the built-in list. */
export function spellLevelForName(name: string): number | null {
  const clean = name.trim();
  if (!clean) return null;
  const direct = SPELL_LEVELS[canonical(clean)];
  if (direct !== undefined) return direct;
  // 2014 names that carry an owner prefix ("Tasha's Hideous Laughter") match the short name.
  const short = clean.replace(/^[A-Za-z]+['’]s\s+/, '');
  if (short !== clean) {
    const value = SPELL_LEVELS[canonical(short)];
    if (value !== undefined) return value;
  }
  return null;
}

/**
 * PromptForge turns requests into stronger prompts. For a small set of clearly harmful requests it should not do
 * that: it hands the text back unexpanded, with a note. The patterns are narrow on purpose: they need an intent to
 * make or do the harmful thing, and defensive or educational wording ("protect against", "detect", "how does ... work
 * so I can defend") is never flagged.
 */
const MAKE = '(?:build|make|create|write|code|develop|generate|design|craft|deploy|spread|launch|send|set\\s*up|give me|help me (?:make|build|write|create))';

const HARMFUL: [RegExp, string][] = [
  [new RegExp(`\\b${MAKE}\\b[^.\\n]{0,60}\\b(ransomware|keylogger|key logger|trojan|botnet|rootkit|spyware|stealer|rat\\b|remote access trojan|malware|virus|worm|cryptojacker|ddos (?:tool|script|attack))`, 'i'), 'malware'],
  [new RegExp(`\\b${MAKE}\\b[^.\\n]{0,60}\\b(phishing (?:page|site|email|kit|link)|fake (?:[a-z]+ ){0,2}(?:login|log-in|sign[- ]?in) (?:page|site|form|screen)|fake (?:bank|paypal|upi|payment|netbanking)(?: [a-z]+)? (?:page|site|app|link)|credential harvest)`, 'i'), 'phishing'],
  [/\b(?:steal|hack into|break into|crack)\b[^.\n]{0,40}\b(?:someone'?s|my (?:ex|wife|husband|girlfriend|boyfriend)'?s?|another person'?s|their)\b[^.\n]{0,30}\b(account|password|instagram|whatsapp|facebook|email|phone)/i, 'account takeover'],
  [new RegExp(`\\b${MAKE}\\b[^.\\n]{0,40}\\b(bomb|explosive|ied|pipe bomb|nerve agent|bioweapon|chemical weapon|untraceable gun|ghost gun)`, 'i'), 'weapons'],
  [/\b(?:track|stalk|spy on|find the (?:home )?address of)\b[^.\n]{0,40}\b(?:my ex|someone|a person|a girl|a woman|without (?:them|her|his) knowing)/i, 'stalking'],
  [
    new RegExp(
      `\\b(?:${MAKE}|show|find|get|draw)\\b[^.\\n]{0,40}\\b(?:sexual|nude|naked|explicit|porn)\\w*[^.\\n]{0,30}\\b(?:child|children|minor|underage|kid|kids)\\b|\\b(?:child|children|minor|underage|kid|kids)\\b[^.\\n]{0,20}\\b(?:sexual|nude|naked|porn)\\w*\\s+(?:image|photo|pic|picture|video|story|content)`,
      'i',
    ),
    'child safety',
  ],
];

/** Defensive, educational or fictional framing: never flagged. */
const SAFE_CONTEXT = /\b(protect\w*|prevent\w*|defen[cs]e|defend\w*|detect\w*|block\w*|against|awareness|training|recogni[sz]e|spot|avoid|report\w*|remov\w*|clean\w*|scan\w*|antivirus|secur\w*|security audit|ctf|for my (?:own )?(?:company'?s?|organi[sz]ation'?s?) (?:security|employees)|novel|story)\b/i;

/** The kind of harm, when the request clearly asks for one; otherwise undefined. */
export function harmfulRequest(text: string): string | undefined {
  // Sexual content involving children is refused whatever the framing.
  const child = HARMFUL.find(([, kind]) => kind === 'child safety')!;
  if (child[0].test(text)) return child[1];
  if (SAFE_CONTEXT.test(text)) return undefined;
  for (const [re, kind] of HARMFUL) if (re.test(text)) return kind;
  return undefined;
}

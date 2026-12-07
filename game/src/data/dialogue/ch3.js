// Chapter 3 scenes: First Mission (Sosshi). Original lines written in character (LEGAL_IP.md).
// Canon frame: Yami sends Asta, Magna and Noelle to Sosshi, where Heath Graice's men attack the villagers.

export const CH3_SCENES = {
  intro: [
    { speaker: 'Magna', text: "Listen up, rookies! First mission as Black Bulls. Some fools are terrorising Sosshi. We crush 'em, we go home." },
    { speaker: 'Noelle', text: "Don't call me a rookie. And why is the ground covered in ice? It isn't even winter." },
    { speaker: 'Asta', text: 'Somebody froze this whole village with magic... The people are hiding. We have to protect them!' },
    { speaker: 'Magna', text: 'Then stay close. I torch them from the back, Noelle soaks them, and you do the shouting. Go!' },
  ],
  boss: [
    { speaker: 'Heath', text: 'Magic Knights. And one of them has no mana at all. How insulting.' },
    { speaker: 'Heath', text: 'This village is my ice garden now. Shatter like the rest of them.' },
    { speaker: 'Asta', text: "Ice is still magic. And magic is exactly what this sword eats!" },
    { speaker: 'Noelle', text: "Asta, his armour of ice! Break it, and we'll pour everything in." },
  ],
  outro: [
    { speaker: 'Heath', text: 'My ice... cut apart... by a peasant without mana...' },
    { speaker: 'Magna', text: "HAH! First mission, total success! Captain Yami's gonna buy us dinner. Probably." },
    { speaker: 'Noelle', text: "You weren't... completely useless, Asta. That's all I'm saying." },
    { speaker: 'Asta', text: "Thanks! Next stop: the Royal Capital! Whoever's behind this, we'll find them!" },
  ],
  defeat: [{ speaker: 'Asta', text: "Not... yet... I promised these people I'd protect them!" }],
};

export const CH3_TIPS = {
  start: 'Magna and Noelle fight beside you. Stay near them and they will burn and soak your enemies.',
  frost: "Heath's frost fields slow you. Dodge out of the circle before it freezes.",
};

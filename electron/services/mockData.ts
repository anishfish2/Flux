
export interface MockContact {
    handle: string;
    name: string;
    persona: 'hero' | 'villain' | 'sidekick' | 'civilian' | 'butler';
    messageCount: number;
    lastContactedDaysAgo: number;
}

const PERSONAS: Record<string, string[]> = {
    hero: [
        "The city needs us tonight.",
        "I found a lead on the Riddler's location.",
        "Patrol report: Sector 7 is clear.",
        "We need to upgrade the Batmobile's armor.",
        "Stay in the shadows.",
        "Justice never sleeps.",
        "Meeting at the Batcave in 10.",
        "Did you analyze the chemical sample?",
        "Gotham is safe for now.",
        "Be careful out there.",
        "The signal is lit. I'm on my way.",
        "Scarecrow is planning something at the water treatment plant.",
        "I need you to run a trace on this plate: GTHM-1939.",
        "Don't engage Two-Face alone. Wait for backup.",
        "The League of Shadows has resurfaced.",
        "I'm uploading the schematics for the new grapple gun.",
        "Keep an eye on the Narrows tonight.",
        "Gordon says the GCPD is overwhelmed.",
        "We fight for those who can't fight for themselves.",
        "Remember your training.",
        "I'm going dark for a few hours.",
        "Check the surveillance feeds from Arkham.",
        "Lucius has a new prototype for us to test.",
        "The mission comes first.",
        "Don't let your emotions cloud your judgment.",
        "We make our own luck.",
        "Gotham is my city.",
        "I am vengeance.",
        "I am the night.",
        "I am Batman."
    ],
    villain: [
        "Why so serious?",
        "Riddle me this, Batman...",
        "Chaos is the only true order.",
        "I have a surprise for you at the bank.",
        "You can't save everyone.",
        "The ice age is coming!",
        "Fear is your greatest enemy.",
        "Let's put a smile on that face.",
        "Gotham will burn.",
        "Catch me if you can.",
        "Tick tock, tick tock... time is running out!",
        "Did you get my invitation to the party?",
        "It's not about the money, it's about sending a message.",
        "Have you ever danced with the devil in the pale moonlight?",
        "My plants are hungry, Batman.",
        "Heads or tails, Batman? Choose wisely.",
        "The penguin sends his regards.",
        "Welcome to my funhouse!",
        "You're just a man in a costume.",
        "I will break you.",
        "Gotham belongs to the criminals now.",
        "A little fear toxin never hurt anyone... much.",
        "Solve this puzzle or the city falls.",
        "You're too late, Dark Knight.",
        "The asylum is open for business.",
        "I'm just ahead of the curve.",
        "Madness is like gravity... all it takes is a little push.",
        "Let's play a game.",
        "You have nothing to threaten me with.",
        "Smile!"
    ],
    sidekick: [
        "Holy smokes, Batman!",
        "I've hacked into the mainframe.",
        "The police scanner is going crazy.",
        "Should I bring the grappling hook?",
        "Training complete, ready for patrol.",
        "Alfred made dinner, don't be late.",
        "I think I found a pattern in the attacks.",
        "Wait for me!",
        "Nice landing!",
        "The suit is acting up again.",
        "I'm tracking the Joker's signal.",
        "Nightwing reporting in. Blüdhaven is quiet.",
        "Oracle says there's a disturbance at the museum.",
        "I can handle this, Bruce. Trust me.",
        "Did you see that takedown? totally awesome.",
        "The Batcycle needs a tune-up.",
        "I'm monitoring the comms.",
        "Don't worry, I've got your back.",
        "Red Hood is causing trouble again.",
        "Can we stop for burgers after this?",
        "I've decrypted the files from Wayne Tech.",
        "Stealth mode engaged.",
        "Look out behind you!",
        "I'm heading to the rendezvous point.",
        "This is way better than homework.",
        "The Riddler's clues make no sense.",
        "I'm not just a sidekick.",
        "Let's do this.",
        "Gotham needs us.",
        "Same Bat-time, same Bat-channel."
    ],
    civilian: [
        "Did you see the Bat-signal?",
        "I hope the Joker doesn't escape again.",
        "Wayne Enterprises stock is up.",
        "Thanks for saving my cat!",
        "Is it safe to go out tonight?",
        "I saw something weird at the docks.",
        "The gala is tomorrow night.",
        "Have you seen the news?",
        "Gotham needs a hero.",
        "Who is Batman really?",
        "I heard an explosion near the chemical plant.",
        "My cousin works at Arkham, he says it's a nightmare.",
        "Did you hear about the breakout?",
        "I think I saw the Batmobile on the highway.",
        "Why does this city have so many blimps?",
        "I'm moving to Metropolis, it's safer there.",
        "Bruce Wayne is throwing another party.",
        "The traffic is terrible because of the police chase.",
        "I found a green question mark painted on my door.",
        "Is it true that Killer Croc lives in the sewers?",
        "I voted for Harvey Dent.",
        "This city is cursed.",
        "Thank you for everything you do.",
        "Be careful, he's dangerous.",
        "I saw a giant bat creature!",
        "Do you think he pays taxes?",
        "I love living in Gotham, despite the crime.",
        "The skyline looks beautiful tonight.",
        "Stay safe.",
        "Did you get the groceries?"
    ],
    butler: [
        "Dinner is served, Master Wayne.",
        "I've taken the liberty of washing the cape.",
        "Perhaps a vacation is in order, sir?",
        "The Batcomputer is fully operational.",
        "Will you be needing the car tonight?",
        "Mind your injuries, sir.",
        "I've prepared a fresh pot of tea.",
        "A package arrived for you.",
        "Don't forget the charity ball.",
        "I shall wait up for you.",
        "The master bedroom has been prepared.",
        "I've updated the security protocols.",
        "Miss Kyle called again, sir.",
        "Your tuxedo is pressed and ready.",
        "Please try not to bleed on the carpet.",
        "I believe Master Dick is looking for you.",
        "The manor is quite empty without you.",
        "I've ordered the parts for the Batwing.",
        "You have a board meeting at 9 AM.",
        "Rest is essential for recovery, sir.",
        "I've prepared a light supper.",
        "The cave is at optimal temperature.",
        "Shall I prepare the medical bay?",
        "You carry the weight of the world on your shoulders.",
        "Remember who you are.",
        "I am always here for you, Master Bruce.",
        "Your father would be proud.",
        "Another long night, I presume?",
        "Good luck, sir.",
        "Welcome home."
    ]
};

const MOCK_CONTACTS: MockContact[] = [
    { handle: '+15550001', name: 'Alfred Pennyworth', persona: 'butler', messageCount: 25000, lastContactedDaysAgo: 0 },
    { handle: '+15550002', name: 'Dick Grayson', persona: 'sidekick', messageCount: 15420, lastContactedDaysAgo: 0 },
    { handle: '+15550003', name: 'Barbara Gordon', persona: 'sidekick', messageCount: 12000, lastContactedDaysAgo: 0 },
    { handle: '+15550004', name: 'Tim Drake', persona: 'sidekick', messageCount: 8900, lastContactedDaysAgo: 1 },
    { handle: '+15550005', name: 'Selina Kyle', persona: 'villain', messageCount: 5200, lastContactedDaysAgo: 2 }, // Catwoman (complicated)
    { handle: '+15550006', name: 'Jim Gordon', persona: 'civilian', messageCount: 9800, lastContactedDaysAgo: 0 },
    { handle: '+15550007', name: 'Lucius Fox', persona: 'civilian', messageCount: 4500, lastContactedDaysAgo: 3 },
    { handle: '+15550008', name: 'The Joker', persona: 'villain', messageCount: 666, lastContactedDaysAgo: 5 },
    { handle: '+15550009', name: 'Edward Nygma', persona: 'villain', messageCount: 400, lastContactedDaysAgo: 10 }, // Riddler
    { handle: '+15550010', name: 'Harvey Dent', persona: 'villain', messageCount: 300, lastContactedDaysAgo: 15 }, // Two-Face
    { handle: '+15550011', name: 'Pamela Isley', persona: 'villain', messageCount: 250, lastContactedDaysAgo: 20 }, // Poison Ivy
    { handle: '+15550012', name: 'Oswald Cobblepot', persona: 'villain', messageCount: 150, lastContactedDaysAgo: 25 }, // Penguin
    { handle: '+15550013', name: 'Jason Todd', persona: 'sidekick', messageCount: 2100, lastContactedDaysAgo: 4 }, // Red Hood
    { handle: '+15550014', name: 'Damian Wayne', persona: 'sidekick', messageCount: 3400, lastContactedDaysAgo: 1 },
    { handle: '+15550015', name: 'Clark Kent', persona: 'hero', messageCount: 500, lastContactedDaysAgo: 30 }, // Superman
    { handle: '+15550016', name: 'Diana Prince', persona: 'hero', messageCount: 450, lastContactedDaysAgo: 45 }, // Wonder Woman
    { handle: '+15550017', name: 'Barry Allen', persona: 'hero', messageCount: 600, lastContactedDaysAgo: 12 }, // Flash
    { handle: '+15550018', name: 'Vicki Vale', persona: 'civilian', messageCount: 120, lastContactedDaysAgo: 8 },
    { handle: '+15550019', name: 'Dr. Leslie Thompkins', persona: 'civilian', messageCount: 800, lastContactedDaysAgo: 6 },
    { handle: '+15550020', name: 'Bane', persona: 'villain', messageCount: 50, lastContactedDaysAgo: 60 },
];

export function updateMockContact(updatedContact: any) {
    const index = MOCK_CONTACTS.findIndex(c => c.handle === updatedContact.handle);
    if (index !== -1) {
        MOCK_CONTACTS[index] = {
            ...MOCK_CONTACTS[index],
            name: updatedContact.name,
            // Update other fields if necessary, but mainly targetInterval is what changes in UI
            // We might need to store targetInterval in MOCK_CONTACTS if we want it to persist properly
            // Currently MOCK_CONTACTS doesn't have targetInterval, it's added in getMockContacts
        };
        // We need to persist the targetInterval somewhere. 
        // Let's add a dynamic override map since MOCK_CONTACTS is static structure
    }
}

const CONTACT_OVERRIDES: Record<string, any> = {};

export function getMockContacts() {
    return MOCK_CONTACTS.map(c => {
        const override = CONTACT_OVERRIDES[c.handle] || {};
        return {
            id: c.handle,
            name: c.name,
            handle: c.handle,
            targetInterval: override.targetInterval || 7,
            lastContactedAt: new Date(Date.now() - c.lastContactedDaysAgo * 24 * 60 * 60 * 1000),
            isFromMe: Math.random() > 0.5,
            unreadCount: Math.random() > 0.8 ? Math.floor(Math.random() * 5) : 0,
            ...override // Apply any other overrides
        };
    });
}

export function updateMockContactOverride(contact: any) {
    CONTACT_OVERRIDES[contact.handle] = {
        ...CONTACT_OVERRIDES[contact.handle],
        ...contact
    };
}

export function getMockInteractionMetrics() {
    return MOCK_CONTACTS.map(c => ({
        handle: c.handle,
        totalMessages: c.messageCount,
        fromMeCount: Math.floor(c.messageCount * (0.4 + Math.random() * 0.2)), // 40-60% from me
        avgLength: Math.floor(20 + Math.random() * 50)
    }));
}

export function getMockContactMessages(handle: string, limit: number = 50) {
    const contact = MOCK_CONTACTS.find(c => c.handle === handle);
    if (!contact) return [];

    const messages = [];
    const templates = [...PERSONAS[contact.persona]]; // Copy to avoid mutation

    // Add specific relationship messages
    if (contact.name === 'The Joker') {
        templates.push(
            "Hahahaha!", "Where are you, Batsy?", "Tick tock...", "I made a balloon animal... it's a bat!",
            "The punchline is coming!", "Why so serious, son?", "Let's put a smile on that face!",
            "I've got a lovely bunch of coconuts... and bombs!", "Miss me?", "You complete me."
        );
    } else if (contact.name === 'Alfred Pennyworth') {
        templates.push(
            "The tea is ready.", "I've stitched up your suit.", "Master Bruce, please rest.",
            "I've prepared the guest room.", "Do be careful, sir.", "The car is ready.",
            "I've polished the silverware.", "Your meeting is at noon.", "Shall I cancel your appointments?"
        );
    } else if (contact.name === 'Jim Gordon') {
        templates.push(
            "Turn on the signal.", "We have a situation at the docks.", "Thanks for the help.",
            "The mayor is breathing down my neck.", "We need you, Batman.", "It's quiet... too quiet.",
            "I've got officers down.", "Meet me on the roof.", "What did you find?"
        );
    } else if (contact.name === 'Selina Kyle') {
        templates.push(
            "Meow.", "Catch me if you can, handsome.", "I saw a shiny diamond today...",
            "Don't wait up.", "You know you love the chase.", "Nine lives, remember?",
            "Dinner tonight?", "I'm not a hero, Bruce.", "Nice suit."
        );
    }

    // Generate messages with some conversation flow simulation
    for (let i = 0; i < limit; i++) {
        const isFromMe = Math.random() > 0.5;

        // Pick a random template
        let text = templates[Math.floor(Math.random() * templates.length)];

        // Add some natural variation
        if (Math.random() > 0.8) text += " ...";
        if (Math.random() > 0.9) text = text.toLowerCase();

        const date = new Date(Date.now() - i * 60 * 60 * 1000 - Math.random() * 1000000);

        messages.push({
            ROWID: i,
            text,
            date,
            isFromMe
        });
    }
    return messages;
}

export function getMockMessageContacts() {
    return MOCK_CONTACTS.map(c => ({
        handle: c.handle,
        name: c.name,
        lastContactedAt: new Date(Date.now() - c.lastContactedDaysAgo * 24 * 60 * 60 * 1000),
        messageCount: c.messageCount
    }));
}

export function getMockGroupChats() {
    return [
        {
            chat_id: 'chat1',
            display_name: 'Bat-Family',
            members: ['+15550001', '+15550002', '+15550003', '+15550004', '+15550013', '+15550014']
        },
        {
            chat_id: 'chat2',
            display_name: 'Justice League',
            members: ['+15550015', '+15550016', '+15550017']
        },
        {
            chat_id: 'chat3',
            display_name: 'Gotham PD',
            members: ['+15550003', '+15550006']
        },
        {
            chat_id: 'chat4',
            display_name: 'Arkham Inmates',
            members: ['+15550008', '+15550009', '+15550010', '+15550011', '+15550012', '+15550020']
        },
        {
            chat_id: 'chat5',
            display_name: 'Wayne Enterprises',
            members: ['+15550001', '+15550007']
        }
    ];
}

import { overlay } from './overlay.mjs';

const MODULE = 'daggerheart-de';
const isGerman = () => game.i18n.lang === 'de';

Hooks.once('init', () => {
    game.settings.register(MODULE, 'welcomeShown', { scope: 'world', config: false, type: Boolean, default: false });
});

Hooks.once('babele.init', babele => {
    babele.registerConverter('daggerheartDe', overlay);
    babele.register({ module: MODULE, lang: 'de', dir: 'compendium' });
});

Hooks.once('ready', async () => {
    if (!isGerman() || game.user !== game.users.activeGM || game.settings.get(MODULE, 'welcomeShown')) return;
    const text = key => game.i18n.localize(`DAGGERHEART_DE.Welcome.${key}`);
    await ChatMessage.create({
        speaker: { alias: text('Alias') },
        whisper: ChatMessage.getWhisperRecipients('GM').map(u => u.id),
        content: `<h3>${text('Title')}</h3><p>${text('Intro')}</p><p>${text('HopeAndFear')}</p><p>${text('Existing')}</p>`
    });
    await game.settings.set(MODULE, 'welcomeShown', true);
});

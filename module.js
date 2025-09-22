Hooks.once('init', () => {
    if (typeof Babele !== 'undefined') {
        const babele = Babele.get();
        babele.register({
            module: 'daggerheart-de',
            lang: 'de',
            dir: 'compendium',
        });
    }
});

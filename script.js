const natures = {
    Hardy: [1,1,1,1,1], Lonely: [1.1,0.9,1,1,1], Brave: [1.1,1,1,1,0.9], Adamant: [1.1,1,0.9,1,1], Naughty: [1.1,1,1,0.9,1],
    Bold: [0.9,1.1,1,1,1], Docile: [1,1,1,1,1], Relaxed: [1,1.1,1,1,0.9], Impish: [1,1.1,0.9,1,1], Lax: [1,1.1,1,0.9,1],
    Timid: [0.9,1,1,1,1.1], Hasty: [1,0.9,1,1,1.1], Serious: [1,1,1,1,1], Jolly: [1,1,0.9,1,1.1], Naive: [1,1,1,0.9,1.1],
    Modest: [0.9,1,1.1,1,1], Mild: [1,0.9,1.1,1,1], Quiet: [1,1,1.1,1,0.9], Bashful: [1,1,1,1,1], Rash: [1,1,1.1,0.9,1],
    Calm: [0.9,1,1,1.1,1], Gentle: [1,0.9,1,1.1,1], Sassy: [1,1,1,1.1,0.9], Careful: [1,1,0.9,1.1,1], Quirky: [1,1,1,1,1]
};

const natureSelect = document.getElementById('pokemon-nature');
for(const nature in natures) {
    const opt = document.createElement('option');
    opt.value = nature;
    opt.innerText = nature;
    natureSelect.appendChild(opt);
}

// 1. Sidebar Toggle Logic
document.getElementById('toggle-sidebar').addEventListener('click', () => {
    document.getElementById('right-sidebar').classList.toggle('collapsed');
});

// 2. Fetching Datalist
async function populateDatalist() {
    try {
        const res = await fetch('https://pokeapi.co/api/v2/pokemon?limit=1500');
        const data = await res.json();
        const datalist = document.getElementById('pokemon-list');
        data.results.forEach(poke => {
            const opt = document.createElement('option');
            opt.value = poke.name;
            datalist.appendChild(opt);
        });
    } catch(err) {
        console.error("Erro ao carregar datalist", err);
    }
}
populateDatalist();

// 3. EV Capping (508)
let previousEvs = {};
document.querySelectorAll('.val-ev').forEach(el => {
    el.addEventListener('focus', e => {
        previousEvs[e.target.dataset.stat] = parseInt(e.target.value) || 0;
    });
    el.addEventListener('input', e => {
        let sum = 0;
        document.querySelectorAll('.val-ev').forEach(inp => sum += parseInt(inp.value) || 0);
        if(sum > 508) {
            e.target.value = previousEvs[e.target.dataset.stat];
        } else {
            previousEvs[e.target.dataset.stat] = parseInt(e.target.value) || 0;
        }
        calculateAll();
    });
});

// 4. API & Mega Logic
let timeoutId;
const searchInput = document.getElementById('pokemon-search');
const statusDiv = document.getElementById('api-status');

let projectorNormalBase = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
let projectorLoadedBase = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
let currentMegas = [];
let projectorNormalSprite = '';
let projectorNormalName = '';

const megaCb = document.getElementById('mega-checkbox');
const megaSelect = document.getElementById('mega-select');
const pokeSprite = document.getElementById('poke-sprite');
const pokeFallback = document.getElementById('poke-sprite-fallback');

function applyBaseStatsToCalc(statsArray) {
    statsArray.forEach(s => {
        const sn = s.stat.name;
        let key = '';
        if(sn === 'hp') key = 'hp';
        if(sn === 'attack') key = 'atk';
        if(sn === 'defense') key = 'def';
        if(sn === 'special-attack') key = 'spa';
        if(sn === 'special-defense') key = 'spd';
        if(sn === 'speed') key = 'spe';
        
        if(key) {
            document.querySelector(`.val-base[data-stat="${key}"]`).value = s.base_stat;
        }
    });
}

function processProjectorBase(statsArray) {
    statsArray.forEach(s => {
        const sn = s.stat.name;
        let key = '';
        if(sn === 'hp') key = 'hp';
        if(sn === 'attack') key = 'atk';
        if(sn === 'defense') key = 'def';
        if(sn === 'special-attack') key = 'spa';
        if(sn === 'special-defense') key = 'spd';
        if(sn === 'speed') key = 'spe';
        
        if(key) {
            projectorLoadedBase[key] = s.base_stat;
        }
    });
}

megaCb.addEventListener('change', async (e) => {
    if(!e.target.checked) {
        // Revert to final evo normal stats
        megaSelect.style.display = 'none';
        projectorLoadedBase = Object.assign({}, projectorNormalBase);
        if(projectorNormalSprite) {
            pokeSprite.src = projectorNormalSprite;
        }
        document.getElementById('disp-name').innerText = projectorNormalName;
        statusDiv.innerText = `OK: Forma Original`;
        calculateAll();
    } else {
        // Apply Mega Stats To Projector
        if(currentMegas.length > 1) {
            megaSelect.style.display = 'block';
        }
        await fetchAndApplyMegaToProjector(megaSelect.value);
    }
});

megaSelect.addEventListener('change', async (e) => {
    await fetchAndApplyMegaToProjector(e.target.value);
});

async function fetchAndApplyMegaToProjector(megaUrl) {
    statusDiv.innerText = "Baixando Mega...";
    try {
        const res = await fetch(megaUrl);
        const data = await res.json();
        
        // Update Projector Stats only!
        processProjectorBase(data.stats);
        
        // Update Sprite to Mega
        if(data.sprites.front_default) {
            pokeSprite.src = data.sprites.front_default;
        }
        
        if (megaSelect.options && megaSelect.options[megaSelect.selectedIndex]) {
            document.getElementById('disp-name').innerText = megaSelect.options[megaSelect.selectedIndex].text;
        } else {
            let cleanName = data.name.replace('-', ' ').toUpperCase();
            document.getElementById('disp-name').innerText = cleanName;
        }

        statusDiv.innerText = `OK MODO ESPECIAL`;
        calculateAll();
    } catch(err) {
        statusDiv.innerText = "Erro no Mega";
    }
}

searchInput.addEventListener('input', (e) => {
    clearTimeout(timeoutId);
    const query = e.target.value.toLowerCase().trim();
    if(query.length < 2) {
        statusDiv.innerText = "";
        return;
    }
    statusDiv.innerText = "Buscando...";
    timeoutId = setTimeout(async () => {
        try {
            // 1. Fetch search pokemon
            const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${query}`);
            if(!res.ok) throw new Error();
            const data = await res.json();
            
            // Set Left Calculator Base Stats with the exact pokemon queried
            applyBaseStatsToCalc(data.stats);

            // Calc Sprite
            const calcSprite = document.getElementById('calc-sprite');
            if(data.sprites.front_default) {
                calcSprite.src = data.sprites.front_default;
                calcSprite.style.display = 'block';
            } else {
                calcSprite.style.display = 'none';
            }

            // 2. Fetch Species to get evolution chain
            const speciesRes = await fetch(data.species.url);
            const speciesData = await speciesRes.json();
            
            let finalEvoName = data.name; // Autopreenchimento reserva
            
            if(speciesData.evolution_chain && speciesData.evolution_chain.url) {
                // 3. Follow Chain to get Final Pokemon
                const evoRes = await fetch(speciesData.evolution_chain.url);
                if(evoRes.ok) {
                    const evoData = await evoRes.json();
                    
                    // Recursive finder to locate where we currently are in the tree
                    const findNode = (chain, speciesName) => {
                        if (chain.species.name === speciesName) return chain;
                        for (let i = 0; i < chain.evolves_to.length; i++) {
                            const found = findNode(chain.evolves_to[i], speciesName);
                            if(found) return found;
                        }
                        return null;
                    };
                    
                    let currentChain = findNode(evoData.chain, speciesData.name) || evoData.chain;
                    
                    while(currentChain.evolves_to && currentChain.evolves_to.length > 0) {
                        currentChain = currentChain.evolves_to[0];
                    }
                    if(currentChain && currentChain.species) {
                        finalEvoName = currentChain.species.name;
                    }
                }
            }
            
            // 4. Fetch final evolution pokemon data
            const finalEvoRes = await fetch(`https://pokeapi.co/api/v2/pokemon/${finalEvoName}`);
            const finalEvoData = await finalEvoRes.json();

            // Set Sidebar Info with Final Evolution logic
            projectorNormalName = finalEvoData.name.toUpperCase();
            document.getElementById('disp-name').innerText = projectorNormalName;
            
            if(finalEvoData.sprites.front_default) {
                pokeSprite.src = finalEvoData.sprites.front_default;
                projectorNormalSprite = finalEvoData.sprites.front_default;
                pokeSprite.style.display = 'block';
                pokeFallback.style.display = 'none';
            } else {
                pokeSprite.style.display = 'none';
                pokeFallback.style.display = 'block';
                projectorNormalSprite = '';
            }

            // Set internal projector memory for the final evolution!
            finalEvoData.stats.forEach(s => {
                let key = '';
                if(s.stat.name === 'hp') key = 'hp';
                if(s.stat.name === 'attack') key = 'atk';
                if(s.stat.name === 'defense') key = 'def';
                if(s.stat.name === 'special-attack') key = 'spa';
                if(s.stat.name === 'special-defense') key = 'spd';
                if(s.stat.name === 'speed') key = 'spe';
                if(key) projectorNormalBase[key] = s.base_stat;
            });
            projectorLoadedBase = Object.assign({}, projectorNormalBase);

            megaCb.checked = false;
            megaSelect.style.display = 'none';
            megaSelect.innerHTML = '';
            currentMegas = [];

            // 5. Check Specials from FINAL EVOLUTION Species
            const finalSpeciesRes = await fetch(finalEvoData.species.url);
            const finalSpeciesData = await finalSpeciesRes.json();
            
            finalSpeciesData.varieties.forEach(v => {
                if(!v.is_default && !v.pokemon.name.includes('-gmax') && !v.pokemon.name.includes('-totem')) {
                    currentMegas.push(v.pokemon);
                }
            });

            if(currentMegas.length > 0) {
                megaCb.disabled = false;
                currentMegas.forEach(m => {
                    const opt = document.createElement('option');
                    opt.value = m.url;
                    let cleanName = m.name.replace(finalEvoData.name + '-', '').replace('-', ' ').toUpperCase();
                    // Custom format string
                    if(m.name.includes('-mega')) cleanName = 'MEGA ' + cleanName.replace('MEGA', '').trim();
                    else cleanName = 'FORMA ' + cleanName;
                    
                    opt.innerText = cleanName;
                    megaSelect.appendChild(opt);
                });
            } else {
                megaCb.disabled = true;
            }

            statusDiv.innerText = `OK: Evolução Base Computada`;
            calculateAll();
        } catch(err) {
            console.error(err);
            statusDiv.innerText = "Falhou no Fetch";
            document.getElementById('disp-name').innerText = "Desconhecido";
            pokeSprite.style.display = 'none';
            pokeFallback.style.display = 'block';
            megaCb.disabled = true;
            megaCb.checked = false;
            megaSelect.style.display = 'none';
        }
    }, 400);
});

// Master Checkbox para Vitaminas
const allVitCheck = document.getElementById('all-vitamins');
const vitCheckboxes = document.querySelectorAll('.val-vit');

allVitCheck.addEventListener('change', (e) => {
    vitCheckboxes.forEach(cb => cb.checked = e.target.checked);
    calculateAll();
});

const modStatusCb = document.getElementById('mod-status-cb');
const rowBase = document.getElementById('row-base');

modStatusCb.addEventListener('change', (e) => {
    rowBase.style.display = e.target.checked ? 'table-row' : 'none';
    calculateAll();
});

// Listeners
document.querySelectorAll('input:not(#pokemon-search), select:not(#mega-select)').forEach(el => {
    el.addEventListener('input', calculateAll);
    el.addEventListener('change', calculateAll);
});

function calculateAll() {
    const level = parseInt(document.getElementById('pokemon-level').value) || 1;
    const natureName = document.getElementById('pokemon-nature').value;
    const natureMods = natures[natureName];
    
    const statsOrder = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
    
    let totalMin = 0; let totalMax = 0;
    let projTotalMin = 0; let projTotalMax = 0;
    let hasInvalid = false;
    let statsMeta = [];
    
    const LVL100 = 100; // Projection level

    // Update Headers
    document.getElementById('hdr-atk').innerText = "Atk" + (natureMods[0] > 1 ? "+" : natureMods[0] < 1 ? "-" : "");
    document.getElementById('hdr-def').innerText = "Def" + (natureMods[1] > 1 ? "+" : natureMods[1] < 1 ? "-" : "");
    document.getElementById('hdr-spa').innerText = "Sp. Atk" + (natureMods[2] > 1 ? "+" : natureMods[2] < 1 ? "-" : "");
    document.getElementById('hdr-spd').innerText = "Sp. Def" + (natureMods[3] > 1 ? "+" : natureMods[3] < 1 ? "-" : "");
    document.getElementById('hdr-spe').innerText = "Spd" + (natureMods[4] > 1 ? "+" : natureMods[4] < 1 ? "-" : "");

    statsOrder.forEach((statId) => {
        // IV Calculator Base ALWAYS uses input (left interface)
        const calcBase = parseInt(document.querySelector(`.val-base[data-stat="${statId}"]`).value) || 0;
        const ev = parseInt(document.querySelector(`.val-ev[data-stat="${statId}"]`).value) || 0;
        const rawActual = parseInt(document.querySelector(`.val-actual[data-stat="${statId}"]`).value) || 0;
        const hasVitamin = document.querySelector(`.val-vit[data-stat="${statId}"]`).checked;
        
        let actualToMatch = hasVitamin ? rawActual : Math.floor((rawActual * 4) / 3);
        let possibleIVs = [];
        
        // 1. ACHAR AS IVS (Usando calcBase)
        for(let iv = 0; iv <= 31; iv++) {
            let calculatedStat = 0;
            if(statId === 'hp') {
                calculatedStat = Math.floor(((2 * calcBase + iv + Math.floor(ev / 4)) * level) / 100) + level + 10;
            } else {
                let modIndex = ['atk','def','spa','spd','spe'].indexOf(statId);
                let core = Math.floor(((2 * calcBase + iv + Math.floor(ev / 4)) * level) / 100) + 5;
                calculatedStat = Math.floor(core * natureMods[modIndex]);
            }
            if(calculatedStat === actualToMatch) possibleIVs.push(iv);
        }
        
        const resDiv = document.querySelector(`.val-iv[data-stat="${statId}"]`);
        resDiv.className = 'val-iv iv-result';
        
        let minIV = 0, maxIV = 0;
        
        if(possibleIVs.length === 0) {
            resDiv.innerText = "X";
            resDiv.classList.add('iv-bad');
            document.getElementById(`proj-${statId}`).innerText = "-";
            hasInvalid = true;
        } else {
            minIV = possibleIVs[0];
            maxIV = possibleIVs[possibleIVs.length - 1];
            
            if(possibleIVs.length === 1) {
                resDiv.innerText = minIV;
            } else {
                resDiv.innerText = `${minIV}-${maxIV}`;
            }
            
            if(maxIV === 31) resDiv.classList.add('iv-perfect');
            else if(maxIV >= 25) resDiv.classList.add('iv-good');
            
            totalMin += minIV;
            totalMax += maxIV;
            statsMeta.push({id: statId, min: minIV, max: maxIV});
            
            // 2. PROJETAR Lvl 100 (Usando projectorLoadedBase)
            let pBase = projectorLoadedBase[statId] || calcBase; // fallback
            document.getElementById(`proj-base-${statId}`).innerText = pBase;
            
            let pMin = 0, pMax = 0;
            if(statId === 'hp') {
                pMin = Math.floor(((2 * pBase + minIV + Math.floor(ev / 4)) * LVL100) / 100) + LVL100 + 10;
                pMax = Math.floor(((2 * pBase + maxIV + Math.floor(ev / 4)) * LVL100) / 100) + LVL100 + 10;
            } else {
                let modIndex = ['atk','def','spa','spd','spe'].indexOf(statId);
                let coreMin = Math.floor(((2 * pBase + minIV + Math.floor(ev / 4)) * LVL100) / 100) + 5;
                let coreMax = Math.floor(((2 * pBase + maxIV + Math.floor(ev / 4)) * LVL100) / 100) + 5;
                
                pMin = Math.floor(coreMin * natureMods[modIndex]);
                pMax = Math.floor(coreMax * natureMods[modIndex]);
            }
            
            document.getElementById(`proj-${statId}`).innerText = (pMin === pMax) ? pMin : `${pMin}-${pMax}`;
            projTotalMin += pMin;
            projTotalMax += pMax;
        }
    });

    const elTotal = document.getElementById('iv-total');
    const elJudge = document.getElementById('iv-judge');
    
    if(hasInvalid) {
        elTotal.innerText = "Inválido";
        elJudge.innerText = "Status incompatíveis detectados.";
        document.getElementById('proj-total').innerText = "-";
    } else {
        elTotal.innerText = (totalMin === totalMax) ? totalMin : `${totalMin}-${totalMax}`;
        
        let pTMin = projTotalMin - 105;
        let pTMax = projTotalMax - 105;
        document.getElementById('proj-total').innerText = (pTMin === pTMax) ? pTMin : `${pTMin}-${pTMax}`;
        
        let totalBaseSum = Object.values(projectorLoadedBase).reduce((a,b)=>a+b, 0);
        if(totalBaseSum === 0) {
            totalBaseSum = ['hp','atk','def','spa','spd','spe'].reduce((sum, stat) => sum + (parseInt(document.querySelector(`.val-base[data-stat="${stat}"]`).value) || 0), 0);
        }
        document.getElementById('proj-base-total').innerText = totalBaseSum;

        let judgeCategory = "Decente";
        if(totalMax >= 151) judgeCategory = "Excepcional";
        else if(totalMax >= 121) judgeCategory = "Relativamente Superior";
        else if(totalMax >= 91) judgeCategory = "Acima da Média";

        let statNames = {hp: "HP", atk: "Ataque", def: "Defesa", spa: "Sp. Ataque", spd: "Sp. Defesa", spe: "Velocidade"};
        let bestMax = Math.max(...statsMeta.map(s => s.max));
        let worstMin = Math.min(...statsMeta.map(s => s.min));

        let bestStats = statsMeta.filter(s => s.max === bestMax).map(s => statNames[s.id]);
        let worstStats = statsMeta.filter(s => s.min === worstMin && s.max !== bestMax).map(s => statNames[s.id]);

        const formatList = (list) => {
            if(list.length === 1) return list[0];
            if(list.length === 2) return list[0] + " e " + list[1];
            return list.slice(0, -1).join(", ") + " e " + list[list.length - 1];
        };

        const getAdj = (val, count) => {
            if(val === 31) return count > 1 ? "são imbatíveis" : "é imbatível";
            if(val >= 26) return count > 1 ? "são fantásticos" : "é fantástico";
            if(val >= 16) return count > 1 ? "são bons" : "é bom";
            return count > 1 ? "são decentes" : "é decente";
        };

        let judgeStr = judgeCategory;
        if(bestStats.length > 0) judgeStr += `, ${formatList(bestStats)} ${getAdj(bestMax, bestStats.length)}`;
        if(worstStats.length > 0) judgeStr += ` e seu ${formatList(worstStats)} ${getAdj(worstMin, worstStats.length)}`;

        elJudge.innerText = judgeStr;
    }
}

calculateAll();

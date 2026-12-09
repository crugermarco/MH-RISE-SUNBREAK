const fs = require('fs');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function loadData(filepath) {
  if (!fs.existsSync(filepath)) {
    return [];
  }
  const data = fs.readFileSync(filepath, 'utf8');
  return JSON.parse(data);
}

function showMonsterInfo(monster) {
  console.log(`\n${'='.repeat(40)}`);
  console.log(`Nombre: ${monster.name}`);
  console.log(`Tipo: ${monster.type}`);
  console.log(`${'-'.repeat(40)}`);
  console.log("Debilidades (0-3 estrellas):");
  for (const [element, value] of Object.entries(monster.weaknesses)) {
    console.log(`  - ${element}: ${value > 0 ? '*'.repeat(value) : 'X'}`);
  }
  
  console.log(`\nPartes Rompibles y Recompensas:`);
  monster.breakable_parts.forEach(partInfo => {
    const rewards = partInfo.rewards.join(", ");
    console.log(`  - ${partInfo.part}: ${rewards}`);
  });
  console.log(`${'='.repeat(40)}\n`);
}

function generateGlobalStats(monsters) {
  if (monsters.length === 0) return;
  
  const totalMonsters = monsters.length;
  const totalBreaks = monsters.reduce((acc, m) => acc + m.breakable_parts.length, 0);
  const avgBreaks = totalBreaks / totalMonsters;
  
  const elementSums = {};
  monsters.forEach(m => {
    for (const [elem, val] of Object.entries(m.weaknesses)) {
      elementSums[elem] = (elementSums[elem] || 0) + val;
    }
  });
  
  let bestElement = '';
  let maxVal = -1;
  for (const [elem, val] of Object.entries(elementSums)) {
    if (val > maxVal) {
      maxVal = val;
      bestElement = elem;
    }
  }
  
  console.log("--- ESTADÍSTICAS GLOBALES ---");
  console.log(`Total de monstruos registrados: ${totalMonsters}`);
  console.log(`Promedio de partes rompibles: ${avgBreaks.toFixed(1)}`);
  console.log(`Elemento más efectivo en general: ${bestElement}`);
  console.log("-----------------------------\n");
}

function mainMenu() {
  const monsters = loadData('monsters.json');
  
  if (monsters.length === 0) {
    console.log("No se encontraron datos de monstruos.");
    rl.close();
    return;
  }

  const prompt = () => {
    console.log("1. Listar todos los monstruos");
    console.log("2. Buscar un monstruo por nombre");
    console.log("3. Ver estadísticas globales");
    console.log("4. Salir");
    rl.question("Seleccione una opción: ", (choice) => {
      if (choice === '1') {
        monsters.forEach(showMonsterInfo);
        prompt();
      } else if (choice === '2') {
        rl.question("Nombre del monstruo: ", (name) => {
          const found = monsters.find(m => m.name.toLowerCase() === name.toLowerCase());
          if (found) {
            showMonsterInfo(found);
          } else {
            console.log("Monstruo no encontrado.");
          }
          prompt();
        });
      } else if (choice === '3') {
        generateGlobalStats(monsters);
        prompt();
      } else if (choice === '4') {
        rl.close();
      } else {
        console.log("Opción no válida.");
        prompt();
      }
    });
  };

  prompt();
}

mainMenu();

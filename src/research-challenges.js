const trivia = [
  [],
  [
    ['Какой газ растения забирают из воздуха для фотосинтеза?', 'Углекислый газ', 'Кислород', 'Азот', 'Водород'],
    ['Какое из этих чисел простое?', '29', '21', '33', '39'],
    ['Что из перечисленного растёт под землёй?', 'Клубень картофеля', 'Соцветие брокколи', 'Стручок гороха', 'Кочан капусты'],
    ['Какой прибор измеряет атмосферное давление?', 'Барометр', 'Термометр', 'Гигрометр', 'Спидометр'],
  ],
  [
    ['У какой планеты один оборот вокруг оси длится дольше её года?', 'Венера', 'Марс', 'Меркурий', 'Нептун'],
    ['Что окрашивает листья в зелёный цвет?', 'Хлорофилл', 'Крахмал', 'Каротин', 'Целлюлоза'],
    ['Почему деревянная ложка на ощупь теплее металлической при той же температуре?', 'Дерево хуже проводит тепло', 'Дерево отражает больше света', 'Дерево плотнее металла', 'Дерево расширяется сильнее'],
    ['Какой металл при комнатной температуре находится в жидком состоянии?', 'Ртуть', 'Олово', 'Цинк', 'Вольфрам'],
  ],
  [
    // NASA Science — Triton, Saturn: Enceladus, and Titan: Facts.
    ['Какой крупный спутник обращается в сторону, противоположную вращению своей планеты?', 'Тритон', 'Титан', 'Европа', 'Ганимед'],
    ['Какой спутник Сатурна выбрасывает из южной полярной области струи воды и льда?', 'Энцелад', 'Рея', 'Япет', 'Мимас'],
    ['Какой газ преобладает в атмосфере Титана?', 'Азот', 'Метан', 'Углекислый газ', 'Гелий'],
    // Australian Antarctic Program — Antarctic fish.
    ['У каких антарктических рыб в крови отсутствует гемоглобин?', 'Ледяные рыбы', 'Антарктические клыкачи', 'Антарктические серебрянки', 'Антарктические тресочки'],
    // Smithsonian Ocean — Built-in Underwater Polarized Lenses?
    ['Какое животное различает круговую поляризацию света?', 'Рак-богомол', 'Морской ёж', 'Рыба-клоун', 'Морская звезда'],
  ],
];

const leisureTrivia = [
  ['Какой ресурс производит угольная шахта?', 'Уголь', 'Мука', 'Яблоки', 'Стекло'],
  ['Что нужно всходам пшеницы после посадки?', 'Вода', 'Топливо', 'Монеты', 'Мука'],
  ['Как называется плод дуба?', 'Жёлудь', 'Орех', 'Груша', 'Шишка'],
  ['Из чего получается мука в мастерской?', 'Пшеница', 'Банки', 'Ягоды', 'Уголь'],
];

function triviaQuestion(pool, draw) {
  const [text,...values] = pool[draw(pool.length)];
  const offset = draw(values.length);
  return { text, values:[...values.slice(offset),...values.slice(0,offset)], answer:values[0] };
}

function determinantProblem(draw) {
  const rows = Array.from({length:3}, () => Array.from({length:3}, () => draw(13) - 6));
  const [[a,b,c],[d,e,f],[g,h,i]] = rows;
  const answer = a*(e*i-f*h) - b*(d*i-f*g) + c*(d*h-e*g);
  return { text:'Найди определитель матрицы.', matrix:rows, answer };
}

function tangentProblem(draw) {
  const slopes = [['−√3',120],['−1',135],['0',0],['1',45],['√3',60]];
  const [slope, answer] = slopes[draw(slopes.length)];
  const a = draw(4) + 2;
  const at = draw(4) + 1;
  const offset = 2*a*at;
  const linear = slope.startsWith('−') ? `− (${offset} + ${slope.slice(1)})x`
    : slope === '0' ? `− ${offset}x` : `+ (${slope} − ${offset})x`;
  return {
    text:'Найди угол наклона касательной к положительному направлению оси x. Ответ в градусах от 0 до 179.',
    formula:`y = ${a}x² ${linear} + 3 при x = ${at}`,
    answer,
  };
}

export function makeLeisureChallenge(type, difficulty, draw) {
  const a = 2 + draw(4 + difficulty * 6);
  const b = 2 + draw(4 + difficulty * 5);
  if (type === 'quiz') return triviaQuestion(leisureTrivia,draw);
  if (type === 'memory') {
    const code = Array.from({length:difficulty + 2}, () => 1 + draw(9)).join('');
    return { text:code, answer:code, memory:true };
  }
  if (type === 'logic') {
    const step = difficulty * 2;
    return { text:`${a}, ${a+step}, ${a+step*2}, ${a+step*3}, …`, answer:a+step*4 };
  }
  if (difficulty === 1) return { text:`${a} + ${b} = ?`, answer:a+b };
  if (difficulty === 2) return { text:`${a} × ${b} = ?`, answer:a*b };
  return { text:`${a} × ${b} − ${b} = ?`, answer:a*b-b };
}

export function makeResearchChallenge(type, difficulty, draw) {
  if (type === 'quiz') return triviaQuestion(trivia[difficulty],draw);
  if (difficulty === 3) return type === 'logic' ? tangentProblem(draw) : determinantProblem(draw);
  const a = draw(12) + 5;
  const b = draw(8) + 3;
  if (type === 'logic') {
    if (difficulty === 1) {
      const terms = [a,a+b,a+b*3,a+b*6,a+b*10];
      return { text:`${terms.join(', ')}, …`, hint:'Разности между соседними числами образуют арифметическую прогрессию.', answer:a+b*15 };
    }
    const divisor = draw(7) + 5;
    return { text:`Какой остаток получится при делении ${a}² + ${b}² на ${divisor}?`, answer:(a*a+b*b) % divisor };
  }
  if (difficulty === 1) {
    return { text:`В магазине ${a*20} банок. Утром продали четверть, вечером ещё ${b*3}. Сколько банок осталось?`, answer:a*15-b*3 };
  }
  const x = draw(12) - 3;
  const y = 1 + draw(8);
  return { text:'Реши систему уравнений. В ответе запиши значение x.',
    formula:`3x + 2y = ${3*x+2*y}\n2x − 5y = ${2*x-5*y}`, answer:x };
}

export function correctResearchAnswer(challenge, guess) {
  const answer = String(guess).trim();
  if (typeof challenge.answer !== 'number') return answer === String(challenge.answer);
  const normalized = answer.replace(/^−/, '-').replace(',', '.');
  return /^[-+]?\d+(?:\.\d+)?$/.test(normalized) && Number(normalized) === challenge.answer;
}

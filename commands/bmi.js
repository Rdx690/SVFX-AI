const { card, err } = require('../lib/ui');
// .bmi 170 65   (height cm, weight kg)
module.exports = {
  name: 'bmi', category: 'TOOLS',
  run: async ({ args, reply, config }) => {
    const h = parseFloat(args[0]), w = parseFloat(args[1]);
    if (!h || !w || h < 50 || h > 272) return reply(err(`Use: ${config.prefix}bmi 170 65   (height in cm, weight in kg)`));
    const bmi = w / ((h / 100) ** 2);
    const cat = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese';
    await reply(card('BMI', [['Height', h + ' cm'], ['Weight', w + ' kg'], ['BMI', bmi.toFixed(1)], ['Category', cat]]));
  }
};

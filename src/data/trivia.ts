import type { TriviaQuestion } from '../types'

// The answers were checked in December 2026 against the EPA (WaterSense and water quality pages), the USGS Water
// Science School, WHO and UNICEF, and the City of Bloomington's water quality reports. Check there before changing one.
export const trivia: Record<number, TriviaQuestion | null> = {
  // Day 1
  11: { question: 'How much of Earth\'s water is fresh water that people can use?', options: ['Less than 1%', 'About 3%', 'About 10%', 'About 25%'], correctIndex: 0, timeLimit: 15, fact: 'Most water is salty, and most fresh water is frozen. Less than 1% is left for us.' },
  12: { question: 'How many gallons of water does the average American use at home each day?', options: ['20 gallons', '50 gallons', '80 gallons', '150 gallons'], correctIndex: 2, timeLimit: 15, fact: 'It is about 80 gallons each, so a family of four can use more than 300 gallons a day.' },
  13: { question: 'Which uses the most water inside a typical home?', options: ['Dishwasher', 'Toilet flushing', 'Showering', 'Laundry'], correctIndex: 1, timeLimit: 15, fact: 'Toilets use more water than anything else indoors, so a leaky one is worth fixing quickly.' },
  14: { question: 'About how long can a person survive without water?', options: ['1 day', '3 days', '7 days', '14 days'], correctIndex: 1, timeLimit: 15, fact: 'People can go weeks without food, but only about 3 days without water.' },
  15: { question: 'Where is most of Earth\'s fresh water?', options: ['Rivers', 'Lakes', 'Glaciers and ice caps', 'Underground'], correctIndex: 2, timeLimit: 15, fact: 'More than two thirds of all fresh water is frozen in glaciers and ice caps.' },
  16: null,

  // Day 2
  21: { question: 'A faucet drips once every second. How much water does it waste in a year?', options: ['30 gallons', '300 gallons', '3,000 gallons', '30,000 gallons'], correctIndex: 2, timeLimit: 15, fact: 'One drip a second adds up to more than 3,000 gallons a year. A new washer often fixes it.' },
  22: { question: 'What is it called when liquid water turns into vapor and rises into the air?', options: ['Condensation', 'Precipitation', 'Evaporation', 'Filtration'], correctIndex: 2, timeLimit: 15, fact: 'The sun warms water until it evaporates. Later it cools into clouds and falls as rain or snow.' },
  23: { question: 'How many gallons of water does it take to produce one pound of beef?', options: ['100 gallons', '500 gallons', '1,000 gallons', '1,800 gallons'], correctIndex: 3, timeLimit: 15, fact: 'It takes about 1,800 gallons, mostly to grow the food that cattle eat.' },
  24: { question: 'How much of an adult\'s body is water?', options: ['About 30%', 'About 45%', 'About 60%', 'About 80%'], correctIndex: 2, timeLimit: 15, fact: 'About 60% of an adult is water. For a newborn baby it is nearly 80%.' },
  25: { question: 'Which country has the most fresh water?', options: ['United States', 'China', 'Russia', 'Brazil'], correctIndex: 3, timeLimit: 15, fact: 'Brazil has the most, and much of it flows through the Amazon.' },
  26: null,

  // Day 3
  31: { question: 'How much water can you save each day by turning off the tap while you brush your teeth?', options: ['1 gallon', '4 gallons', '8 gallons', '20 gallons'], correctIndex: 2, timeLimit: 15, fact: 'Turning it off morning and night saves up to 8 gallons a day, or more than 200 a month.' },
  32: { question: 'What is an aquifer?', options: ['A type of water filter', 'An underground layer of water-bearing rock', 'A water treatment plant', 'A type of reservoir'], correctIndex: 1, timeLimit: 15, fact: 'Aquifers are layers of rock and sand that hold water. Bloomington\'s wells reach down into them.' },
  33: { question: 'How much water does a 10-minute shower use with a water-saving showerhead?', options: ['5 gallons', '10 gallons', '20 gallons', '40 gallons'], correctIndex: 2, timeLimit: 15, fact: 'It uses up to 2 gallons a minute, so 10 minutes takes 20. A standard one uses 25.' },
  34: { question: 'What pollutes the most rivers and streams in the United States?', options: ['Factory waste', 'Runoff from farms', 'Sewage', 'Oil spills'], correctIndex: 1, timeLimit: 15, fact: 'Rain washes soil, fertilizer and manure off fields and into rivers and streams.' },
  35: { question: 'How much of Earth\'s surface is covered by water?', options: ['About 50%', 'About 60%', 'About 71%', 'About 85%'], correctIndex: 2, timeLimit: 15, fact: 'Water covers about 71% of Earth, and nearly all of that is ocean.' },
  36: null,

  // Day 4
  41: { question: 'What do we call water that is safe to drink?', options: ['Distilled water', 'Potable water', 'Mineral water', 'Spring water'], correctIndex: 1, timeLimit: 15, fact: 'Potable means safe to drink. Tap water is tested often to make sure it is.' },
  42: { question: 'How much water does it take to make one glass of orange juice?', options: ['1 gallon', '5 gallons', '15 gallons', '45 gallons'], correctIndex: 3, timeLimit: 15, fact: 'It takes about 45 gallons, nearly all of it to grow the oranges.' },
  43: { question: 'What is the largest ocean on Earth?', options: ['Atlantic', 'Indian', 'Arctic', 'Pacific'], correctIndex: 3, timeLimit: 15, fact: 'The Pacific is larger than all of Earth\'s land put together.' },
  44: { question: 'What should you never pour down the kitchen drain?', options: ['Cooking grease', 'Soapy water', 'Melted ice', 'Cold tea'], correctIndex: 0, timeLimit: 15, fact: 'Grease hardens and blocks sewer pipes. Let it cool in a can, then put it in the trash.' },
  45: { question: 'What is the chemical formula for water?', options: ['HO2', 'H2O', 'H2O2', 'OH'], correctIndex: 1, timeLimit: 15, fact: 'Every water molecule is two hydrogen atoms joined to one oxygen atom.' },
  46: null,

  // Day 5
  51: { question: 'How many people worldwide do not have safe drinking water at home?', options: ['100 million', '500 million', '1 billion', '2 billion'], correctIndex: 3, timeLimit: 15, fact: 'About 2 billion people, or 1 in every 4, still do not have safe water at home.' },
  52: { question: 'What is another name for the water cycle?', options: ['Hydrologic cycle', 'Aquatic cycle', 'Hydration cycle', 'Moisture cycle'], correctIndex: 0, timeLimit: 15, fact: 'Hydro means water. The same water has been going round this cycle for billions of years.' },
  53: { question: 'Where does most of Bloomington\'s tap water come from?', options: ['Lake Superior', 'Rain barrels', 'The Minnesota River', 'Deep wells'], correctIndex: 3, timeLimit: 15, fact: 'Most comes from the city\'s own deep wells. The rest is bought from Minneapolis.' },
  54: { question: 'How much water can a hose waste each minute if you leave it running?', options: ['Half a gallon', '1 gallon', '2 gallons', '6 gallons'], correctIndex: 3, timeLimit: 15, fact: 'It can waste 6 gallons a minute. Washing a bike with a bucket and sponge takes only a few.' },
  55: { question: 'What is the deepest place in the ocean?', options: ['Mariana Trench', 'Puerto Rico Trench', 'Java Trench', 'Tonga Trench'], correctIndex: 0, timeLimit: 15, fact: 'The Mariana Trench is almost 7 miles deep. Mount Everest would fit inside it.' },
  56: null,
}

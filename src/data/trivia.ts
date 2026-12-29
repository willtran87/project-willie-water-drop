import type { TriviaQuestion } from '../types'

// The answers were checked in December 2026. The first question of each level is from the EPA (WaterSense and water quality
// pages), the USGS Water Science School, WHO and UNICEF, and the City of Bloomington's water quality reports. The others have
// their source above them. Check there before changing one, and leave the ids alone: players' progress refers to them.
const trivia: Record<number, readonly TriviaQuestion[]> = {
  // Day 1
  11: [
    { id: '11-1', question: 'How much of Earth\'s water is fresh water that people can use?', options: ['Less than 1%', 'About 3%', 'About 10%', 'About 25%'], correctIndex: 0, fact: 'Most water is salty, and most fresh water is frozen. Less than 1% is left for us.' },
    // https://www.weather.gov/ama/heatindex
    { id: '11-2', question: 'What does sweating do for your body?', options: ['Makes your bones stronger', 'Helps you see better', 'Cools it down', 'Fills your lungs'], correctIndex: 2, fact: 'As sweat evaporates, it carries heat away from your body. Sweat dries more slowly on a humid day.' },
    // https://www.usgs.gov/water-science-school/science/facts-about-water
    { id: '11-3', question: 'About how much does a gallon of water weigh?', options: ['2 pounds', '8 pounds', '20 pounds', '50 pounds'], correctIndex: 1, fact: 'A gallon of water weighs a little over 8 pounds, so five gallons weigh more than 40 pounds.' },
  ],
  12: [
    { id: '12-1', question: 'How many gallons of water does the average American use at home each day?', options: ['20 gallons', '50 gallons', '80 gallons', '150 gallons'], correctIndex: 2, fact: 'It is about 80 gallons each, so a family of four can use more than 300 gallons a day.' },
    // https://www.usgs.gov/water-science-school/science/water-density
    { id: '12-2', question: 'Why does ice float in water?', options: ['It is saltier', 'It is warmer', 'It is heavier', 'It is less dense'], correctIndex: 3, fact: 'Water molecules spread apart as they freeze, so a cup of solid ice weighs less than a cup of water.' },
    // https://oceanservice.noaa.gov/facts/oceanfreeze.html
    { id: '12-3', question: 'What is the freezing point of fresh water?', options: ['32°F', '45°F', '60°F', '75°F'], correctIndex: 0, fact: 'Fresh water freezes at 32°F. Salty ocean water has to get colder, to about 28°F, before it freezes.' },
  ],
  13: [
    { id: '13-1', question: 'Which uses the most water inside a typical home?', options: ['Dishwasher', 'Toilet flushing', 'Showering', 'Laundry'], correctIndex: 1, fact: 'Toilets use more water than anything else indoors, so a leaky one is worth fixing quickly.' },
    // https://www.usgs.gov/water-science-school/science/surface-tension-and-water
    { id: '13-2', question: 'What lets a water strider walk on top of a pond?', options: ['Strong magnets', 'Surface tension', 'Underwater currents', 'Floating leaves'], correctIndex: 1, fact: 'Water molecules cling together, so the surface acts like a stretchy skin that can hold up small insects.' },
    // https://www.usgs.gov/water-science-school/science/water-universal-solvent
    { id: '13-3', question: 'Why is water called the universal solvent?', options: ['It covers the whole universe', 'It never freezes', 'It has no weight', 'It dissolves so many things'], correctIndex: 3, fact: 'Water cannot dissolve everything, but it dissolves more substances than any other liquid.' },
  ],
  14: [
    { id: '14-1', question: 'About how long can a person survive without water?', options: ['3 hours', '3 days', '3 weeks', '3 months'], correctIndex: 1, fact: 'People can go weeks without food, but only about 3 days without water.' },
    // https://www.usgs.gov/water-science-school/science/capillary-action-and-water
    { id: '14-2', question: 'How do most plants take in water from the soil?', options: ['Through their flowers', 'Through their seeds', 'Through their roots', 'Through their fruit'], correctIndex: 2, fact: 'Nutrients dissolve in the water in soil, so roots bring in water and nutrients together.' },
    // https://www.usgs.gov/water-science-school/science/dissolved-oxygen-and-water
    { id: '14-3', question: 'Which gas dissolved in lakes and rivers do fish breathe?', options: ['Helium', 'Oxygen', 'Methane', 'Hydrogen'], correctIndex: 1, fact: 'Most of the oxygen in a stream comes from the air. Fast water usually holds more than still water.' },
  ],
  15: [
    { id: '15-1', question: 'Where is most of Earth\'s fresh water?', options: ['Rivers', 'Lakes', 'Glaciers and ice caps', 'Underground'], correctIndex: 2, fact: 'More than two thirds of all fresh water is frozen in glaciers and ice caps.' },
    // https://www.epa.gov/watersense/start-saving
    { id: '15-2', question: 'When should you run the dishwasher to save water?', options: ['After every cup', 'When it is half empty', 'Every hour', 'When it is full'], correctIndex: 3, fact: 'A dishwasher usually uses less water than washing dishes by hand. Fill it up before you start it.' },
    // https://www.epa.gov/watersense/start-saving
    { id: '15-3', question: 'What is a good way to get cold water without wasting any?', options: ['Chill a pitcher of water', 'Run the tap longer', 'Leave the hose running', 'Flush the toilet first'], correctIndex: 0, fact: 'With a pitcher in the refrigerator, nobody has to run the tap until the water gets cold.' },
    // https://www.epa.gov/watersense/fix-leak-week
    { id: '15-4', isAboutBoss: true, question: 'What often makes a faucet like Drippy leak?', options: ['Too much rain', 'A worn washer', 'A full water tower', 'Soapy hands'], correctIndex: 1, fact: 'Old, worn washers often make faucets leak. It takes only a few tools to put in a new one.' },
  ],

  // Day 2
  21: [
    { id: '21-1', question: 'A faucet drips once every second. How much water does it waste in a year?', options: ['30 gallons', '300 gallons', '3,000 gallons', '30,000 gallons'], correctIndex: 2, fact: 'One drip a second adds up to more than 3,000 gallons a year. A new washer often fixes it.' },
    // https://www.health.state.mn.us/communities/environment/water/factsheet/ddbp.html
    { id: '21-2', question: 'Why is chlorine added to drinking water?', options: ['To kill germs', 'To make it bluer', 'To add bubbles', 'To keep it cold'], correctIndex: 0, fact: 'Chlorine keeps working as the water travels through pipes, all the way to your tap.' },
    // https://www.health.state.mn.us/communities/environment/water/com/fluoride.html
    { id: '21-3', question: 'What does fluoride in drinking water help protect?', options: ['Your hair', 'Your eyes', 'Your teeth', 'Your ears'], correctIndex: 2, fact: 'Fluoride helps prevent cavities. Bloomington adds a small amount at its water treatment plant.' },
  ],
  22: [
    { id: '22-1', question: 'What is it called when liquid water turns into vapor and rises into the air?', options: ['Condensation', 'Precipitation', 'Evaporation', 'Filtration'], correctIndex: 2, fact: 'The sun warms water until it evaporates. Later it cools into clouds and falls as rain or snow.' },
    // https://www.usgs.gov/water-science-school/science/hardness-water
    { id: '22-2', question: 'What does hard water have a lot of?', options: ['Ice crystals', 'Air bubbles', 'Chlorine', 'Dissolved minerals'], correctIndex: 3, fact: 'The minerals are mostly calcium and magnesium. They can cause soap scum and leave crusty scale in pipes.' },
    // https://www.bloomingtonmn.gov/sites/default/files/2026-06/06_26wqr_web.pdf
    { id: '22-3', question: 'What does Bloomington\'s water plant add to soften the water?', options: ['Sugar', 'Lime', 'Vinegar', 'Cooking oil'], correctIndex: 1, fact: 'This lime is not the fruit. It makes hard minerals clump and sink, and farmers reuse the leftovers.' },
  ],
  23: [
    { id: '23-1', question: 'How many gallons of water does it take to produce one pound of beef?', options: ['100 gallons', '500 gallons', '1,000 gallons', '1,800 gallons'], correctIndex: 3, fact: 'It takes about 1,800 gallons, mostly to grow the food that cattle eat.' },
    // https://www.stpaul.gov/departments/saint-paul-regional-water-services/about-sprws/sprws-newsletter/how-water-towers-keep
    { id: '23-2', question: 'What gives water from a water tower its pressure?', options: ['Wind', 'Sunlight', 'Magnets', 'Gravity'], correctIndex: 3, fact: 'A water tower holds water high above the ground, so gravity pushes it down and through pipes to homes.' },
    // https://www.health.state.mn.us/communities/environment/water/noncom/swtreatproc.html
    { id: '23-3', question: 'What does a filter do at a water treatment plant?', options: ['Traps tiny particles', 'Heats the water', 'Measures the water', 'Adds healthy vitamins'], correctIndex: 0, fact: 'Some germs are too small for filters to catch, so plants usually kill them with chlorine.' },
  ],
  24: [
    { id: '24-1', question: 'How much of an adult\'s body is water?', options: ['About 30%', 'About 45%', 'About 60%', 'About 80%'], correctIndex: 2, fact: 'About 60% of an adult is water. For a newborn baby it is nearly 80%.' },
    // https://www.health.state.mn.us/communities/environment/water/wells/waterquality/tips.html
    { id: '24-2', question: 'Who should test the water from a private well?', options: ['The mail carrier', 'The well\'s owner', 'The nearest school', 'The weather service'], correctIndex: 1, fact: 'The Minnesota Department of Health recommends testing well water every year for bacteria and nitrate.' },
    // https://www.usgs.gov/water-science-school/science/groundwater-wells
    { id: '24-3', question: 'What usually brings water up from a deep well?', options: ['A ladder', 'A magnet', 'A pump', 'A fan'], correctIndex: 2, fact: 'Some drilled wells go down more than 1,000 feet. A pump in the well pushes water to the surface.' },
  ],
  25: [
    { id: '25-1', question: 'Which country has the most fresh water?', options: ['United States', 'China', 'Russia', 'Brazil'], correctIndex: 3, fact: 'Brazil has the most, and much of it flows through the Amazon.' },
    // https://www.epa.gov/ccr/ccr-information-consumers
    { id: '25-2', question: 'What must city water suppliers send their customers every year?', options: ['A free faucet', 'A water quality report', 'A bottle of water', 'A new water meter'], correctIndex: 1, fact: 'The report tells people where their water comes from and what was found when it was tested.' },
    // https://www.epa.gov/ground-water-and-drinking-water/emergency-disinfection-drinking-water
    { id: '25-3', question: 'What does boiling water do to germs in it?', options: ['Feeds them', 'Hides them', 'Freezes them', 'Kills them'], correctIndex: 3, fact: 'When officials say to boil water, an adult should keep it at a rolling boil for at least one minute.' },
    // https://www.cdc.gov/drinking-water/about/how-water-treatment-works.html
    { id: '25-4', isAboutBoss: true, question: 'What happens first when cloudy water like The Murk is cleaned?', options: ['It is put in bottles', 'It is frozen', 'Dirt clumps and sinks', 'It is dyed blue'], correctIndex: 2, fact: 'First the dirt clumps together and sinks. Then the water is filtered, and chlorine or something like it kills germs.' },
  ],

  // Day 3
  31: [
    { id: '31-1', question: 'How much water can you save each day by turning off the tap while you brush your teeth?', options: ['1 gallon', '4 gallons', '8 gallons', '20 gallons'], correctIndex: 2, fact: 'Turning it off morning and night saves up to 8 gallons a day, or more than 200 a month.' },
    // https://www.usgs.gov/water-science-school/science/watersheds-and-drainage-basins
    { id: '31-2', question: 'What is a watershed?', options: ['Land draining to one place', 'A shed for storing water', 'A very tall waterfall', 'A boat that cleans lakes'], correctIndex: 0, fact: 'Streams and rain in a watershed drain to the same river, lake or bay. You are in one now.' },
    // https://www.nps.gov/miss/riverfacts.htm
    { id: '31-3', question: 'Where does the Mississippi River begin?', options: ['Lake Superior', 'Mille Lacs Lake', 'Lake Itasca', 'Lake Minnetonka'], correctIndex: 2, fact: 'The Mississippi is only 20 to 30 feet wide at Lake Itasca. Near Bena, Minnesota, it spreads wider than 11 miles.' },
  ],
  32: [
    { id: '32-1', question: 'What is an aquifer?', options: ['A type of water filter', 'Underground rock that holds water', 'A water treatment plant', 'A kind of water tower'], correctIndex: 1, fact: 'Aquifers are layers of rock and sand with water in the gaps. Bloomington\'s wells reach down into them.' },
    // https://www.nps.gov/miss/learn/historyculture/confluence.htm
    { id: '32-2', question: 'Which river joins the Mississippi near Fort Snelling?', options: ['Red River', 'Minnesota River', 'Ohio River', 'Missouri River'], correctIndex: 1, fact: 'Dakota people call the place where the Minnesota and Mississippi rivers meet Bdote.' },
    // https://www.dnr.state.mn.us/faq/mnfacts/index.html
    { id: '32-3', question: 'The name Minnesota comes from a Dakota phrase about what?', options: ['Wolves', 'Pine trees', 'Snow', 'Water'], correctIndex: 3, fact: 'The phrase is Mni Sota Makoce. One translation is land where the waters reflect the clouds.' },
  ],
  33: [
    { id: '33-1', question: 'How much water does a 10-minute shower use with a water-saving showerhead?', options: ['5 gallons', '10 gallons', '20 gallons', '40 gallons'], correctIndex: 2, fact: 'It uses up to 2 gallons a minute, so 10 minutes takes 20. A standard one uses 25.' },
    // https://www.bloomingtonmn.gov/eng/water-and-you
    { id: '33-2', question: 'Where does water go after it enters a street storm drain in Bloomington?', options: ['Lakes, ponds and streams', 'A drinking water plant', 'The nearest water tower', 'Kitchen taps'], correctIndex: 0, fact: 'Storm drain water is not cleaned on the way, so keep leaves, litter and pet waste out of the street.' },
    // https://www.pca.state.mn.us/air-water-land-climate/water-pollutants
    { id: '33-3', question: 'How much fresh water can one teaspoon of salt pollute for good?', options: ['5 gallons', '500 gallons', '5,000 gallons', '50,000 gallons'], correctIndex: 0, fact: 'Salt used on icy roads gets into lakes and streams, and there is no practical way to remove it.' },
  ],
  34: [
    { id: '34-1', question: 'What pollutes the most rivers and streams in the United States?', options: ['Factory waste', 'Runoff from farms', 'Sewage', 'Oil spills'], correctIndex: 1, fact: 'Rain washes soil, fertilizer and manure off fields and into rivers and streams.' },
    // https://www.epa.gov/wetlands/why-are-wetlands-important
    { id: '34-2', question: 'How do wetlands help when heavy rain falls?', options: ['They make clouds', 'They heat the ground', 'They soak up floodwater', 'They block the wind'], correctIndex: 2, fact: 'Wetlands work like sponges. They trap water and let it out slowly, which makes floods smaller.' },
    // https://www.usgs.gov/faqs/what-groundwater
    { id: '34-3', question: 'How does water get into the ground to become groundwater?', options: ['Volcanoes push it down', 'Rain and snowmelt soak in', 'Moles carry it down', 'Magnets pull it down'], correctIndex: 1, fact: 'Some groundwater has been underground for only days. Some deep groundwater has been there for centuries.' },
  ],
  35: [
    { id: '35-1', question: 'How much of Earth\'s surface is covered by water?', options: ['About 50%', 'About 60%', 'About 71%', 'About 85%'], correctIndex: 2, fact: 'Water covers about 71% of Earth, and nearly all of that is ocean.' },
    // https://www.nesdis.noaa.gov/about/k-12-education/ice-snow/how-do-snowflakes-form
    { id: '35-2', question: 'How many sides does a snow crystal usually have?', options: ['Three', 'Four', 'Six', 'Ten'], correctIndex: 2, fact: 'Water molecules lock together in a six-sided pattern as they freeze, and that gives snowflakes their shape.' },
    // https://www.epa.gov/nutrientpollution/basic-information-nutrient-pollution
    { id: '35-3', question: 'What grows too fast when fertilizer washes into a lake?', options: ['Coral', 'Seashells', 'Pine trees', 'Algae'], correctIndex: 3, fact: 'Big blooms of algae can leave fish without enough oxygen. Some can also make people and animals sick.' },
    // https://www.bloomingtonmn.gov/eng/water-and-you
    { id: '35-4', isAboutBoss: true, question: 'What feeds Al G. Bloom when it washes down a storm drain?', options: ['Leaves and grass clippings', 'Pebbles', 'Rubber ducks', 'Clean rain'], correctIndex: 0, fact: 'Storm drains lead to lakes and creeks, and the water is not cleaned first. Raking up leaves keeps algae small.' },
  ],

  // Day 4
  41: [
    { id: '41-1', question: 'What do we call water that is safe to drink?', options: ['Distilled water', 'Potable water', 'Mineral water', 'Spring water'], correctIndex: 1, fact: 'Potable means safe to drink. Tap water is tested often to make sure it is.' },
    // https://www.epa.gov/watersense/fix-leak-week
    { id: '41-2', question: 'What does a water meter measure?', options: ['How warm water is', 'How much water is used', 'How old pipes are', 'How clean water is'], correctIndex: 1, fact: 'If the meter changes while nobody is using any water, there is probably a leak.' },
    // https://www.epa.gov/watersense/fix-leak-week
    { id: '41-3', question: 'What can you put in a toilet tank to check for leaks?', options: ['Cooking oil', 'Sand', 'Toothpaste', 'Food coloring'], correctIndex: 3, fact: 'Wait 10 minutes without flushing. If color shows up in the bowl, the toilet is leaking.' },
  ],
  42: [
    { id: '42-1', question: 'How much water does it take to make one glass of orange juice?', options: ['1 gallon', '5 gallons', '15 gallons', '45 gallons'], correctIndex: 3, fact: 'It takes about 45 gallons, nearly all of it to grow the oranges.' },
    // https://metrocouncil.org/Wastewater-Water/Planning/Wastewater/What-Not-To-Flush/Educators.aspx
    { id: '42-2', question: 'Which of these is safe to flush down a toilet?', options: ['Toilet paper', 'Wet wipes', 'Paper towels', 'Dental floss'], correctIndex: 0, fact: 'Wipes do not break down, even if the package says flushable. They can clog pipes and pumps.' },
    // https://www.weather.gov/safety/cold-after
    { id: '42-3', question: 'Why can water pipes burst in very cold weather?', options: ['Metal melts in the cold', 'Water gets much heavier', 'Water expands as it freezes', 'Ice makes pipes rust'], correctIndex: 2, fact: 'Pipes in outside walls and cold basements freeze most often, so keep those places warm.' },
  ],
  43: [
    { id: '43-1', question: 'What is the largest ocean on Earth?', options: ['Atlantic', 'Indian', 'Arctic', 'Pacific'], correctIndex: 3, fact: 'The Pacific is larger than all of Earth\'s land put together.' },
    // https://www.bloomingtonmn.gov/util/utilities-division
    { id: '43-2', question: 'What should neighbors do for a fire hydrant after a big snowfall?', options: ['Cover it with blankets', 'Clear the snow away', 'Turn it on', 'Paint it white'], correctIndex: 1, fact: 'Bloomington asks neighbors to help so firefighters can reach hydrants quickly in an emergency.' },
    // https://www.epa.gov/watersense/when-its-hot
    { id: '43-3', question: 'When is the best time to water a lawn on a hot day?', options: ['Early morning', 'Noon', '1 p.m.', '3 p.m.'], correctIndex: 0, fact: 'In the middle of the day, hot sun dries up much of the water before plants can use it.' },
  ],
  44: [
    { id: '44-1', question: 'What should you never pour down the kitchen drain?', options: ['Cooking grease', 'Soapy water', 'Melted ice', 'Cold tea'], correctIndex: 0, fact: 'Grease hardens and blocks sewer pipes. Let it cool in a can, then put it in the trash.' },
    // https://www.epa.gov/watersense/residential-toilets
    { id: '44-2', question: 'About how much water does a new water-saving toilet use per flush?', options: ['1 gallon', '5 gallons', '10 gallons', '20 gallons'], correctIndex: 0, fact: 'Water-saving toilets use 1.28 gallons or less. Some older toilets use as much as 6 gallons a flush.' },
    // https://gopherstateonecall.org/homeowners/
    { id: '44-3', question: 'What color marks buried water pipes before people dig in Minnesota?', options: ['Red', 'Yellow', 'Orange', 'Blue'], correctIndex: 3, fact: 'Contact 811 before you dig, even in a garden. Green marks sewers and yellow marks gas lines.' },
  ],
  45: [
    { id: '45-1', question: 'What is the chemical formula for water?', options: ['HO2', 'H2O', 'H2O2', 'OH'], correctIndex: 1, fact: 'Every water molecule is two hydrogen atoms joined to one oxygen atom.' },
    // https://www.health.state.mn.us/communities/environment/water/contaminants/lead.html
    { id: '45-2', question: 'Which of these is best for drinking and cooking at home?', options: ['Hot tap water', 'Bathtub water', 'Cold tap water', 'Rain barrel water'], correctIndex: 2, fact: 'Hot water can pull more lead out of old pipes than cold water does.' },
    // https://www.epa.gov/watersense/showerheads
    { id: '45-3', question: 'Besides water, what does a shorter hot shower save?', options: ['Sunlight', 'Energy', 'Salt', 'Paper'], correctIndex: 1, fact: 'It takes energy to heat water, so using less hot water can lower two bills at once.' },
    // https://www.epa.gov/watersense/fix-leak-week
    { id: '45-4', isAboutBoss: true, question: 'What often needs replacing when a toilet like The Phantom Flusher leaks?', options: ['The seat', 'The mirror', 'The bathroom floor', 'The flapper'], correctIndex: 3, fact: 'The flapper is a rubber part in the tank, and rubber wears out. If food coloring from the tank shows up in the bowl, the toilet leaks.' },
  ],

  // Day 5
  51: [
    { id: '51-1', question: 'How many people worldwide do not have safe drinking water at home?', options: ['100 million', '500 million', '1 billion', '2 billion'], correctIndex: 3, fact: 'About 2 billion people, or 1 in every 4, still do not have safe water at home.' },
    // https://www.bloomingtonmn.gov/util/wastewater-sanitary-sewer-collection
    { id: '51-2', question: 'What are the pipes that carry used water away from homes called?', options: ['Gas lines', 'Water mains', 'Sewers', 'Downspouts'], correctIndex: 2, fact: 'In one year, Bloomington crews inspected and cleaned nearly 300 miles of sewer pipe.' },
    // https://www.bloomingtonmn.gov/util/wastewater-sanitary-sewer-collection
    { id: '51-3', question: 'Where does Bloomington\'s wastewater go to be cleaned?', options: ['A treatment plant in Eagan', 'A water tower in Edina', 'A pond in Duluth', 'Lake Superior'], correctIndex: 0, fact: 'Bloomington\'s sewer pipes cross under the Minnesota River. After treatment, the clean water goes back into that river.' },
  ],
  52: [
    { id: '52-1', question: 'What is another name for the water cycle?', options: ['Hydrologic cycle', 'Aquatic cycle', 'Hydration cycle', 'Moisture cycle'], correctIndex: 0, fact: 'Hydro means water. The same water has been going round this cycle for billions of years.' },
    // https://www.epa.gov/sites/default/files/2015-09/documents/primer.pdf
    { id: '52-2', question: 'What tiny living things help clean wastewater?', options: ['Ants', 'Bacteria', 'Spiders', 'Mosquitoes'], correctIndex: 1, fact: 'Bacteria eat the waste. Many treatment plants mix in air because these bacteria need oxygen to work.' },
    // https://archive.epa.gov/water/archive/web/pdf/2001_11_15_consumer_hist.pdf
    { id: '52-3', question: 'What did Dr. John Snow link to cholera in London in the 1850s?', options: ['Snowy weather', 'Stray cats', 'Rotten fruit', 'A dirty well'], correctIndex: 3, fact: 'Dr. Snow showed that people were getting sick from a public well polluted by sewage.' },
  ],
  53: [
    { id: '53-1', question: 'Where does most of Bloomington\'s tap water come from?', options: ['Lake Superior', 'Rain barrels', 'The Minnesota River', 'Deep wells'], correctIndex: 3, fact: 'Most comes from the city\'s own deep wells. The rest is bought from Minneapolis.' },
    // https://www.usgs.gov/water-science-school/science/aqueducts-move-water-past-and-today
    { id: '53-2', question: 'What did the ancient Romans build to carry water to their cities?', options: ['Aqueducts', 'Windmills', 'Lighthouses', 'Submarines'], correctIndex: 0, fact: 'One Roman aqueduct, built in 19 B.C. and repaired several times, still brings water to fountains in Rome.' },
    // https://oceanservice.noaa.gov/facts/whysalty.html
    { id: '53-3', question: 'Where does most of the salt in the ocean come from?', options: ['Fish', 'Melting icebergs', 'Rocks on land', 'Sunken ships'], correctIndex: 2, fact: 'Rain slowly wears away rocks, and rivers carry the salts from them to the sea.' },
  ],
  54: [
    { id: '54-1', question: 'How much water can a hose waste each minute if you leave it running?', options: ['Half a gallon', '1 gallon', '2 gallons', '6 gallons'], correctIndex: 3, fact: 'It can waste 6 gallons a minute. Washing a bike with a bucket and sponge takes only a few.' },
    // https://www.bas.ac.uk/about/education-and-schools/antarctic-factsheet/
    { id: '54-2', question: 'Which continent is the driest on Earth?', options: ['Africa', 'Antarctica', 'Asia', 'Europe'], correctIndex: 1, fact: 'Antarctica is covered in ice, yet so little snow falls there that it counts as a desert.' },
    // https://www.unicef.org/press-releases/women-and-girls-bear-brunt-water-and-sanitation-crisis-new-unicef-who-report
    { id: '54-3', question: 'Around the world, who usually fetches water for homes that have none nearby?', options: ['Women and girls', 'Police officers', 'Bus drivers', 'Tourists'], correctIndex: 0, fact: 'Women and girls fetch the water in 7 out of 10 of these homes, which can take time from school.' },
  ],
  55: [
    { id: '55-1', question: 'What is the deepest place in the ocean?', options: ['Mariana Trench', 'Puerto Rico Trench', 'Java Trench', 'Tonga Trench'], correctIndex: 0, fact: 'The Mariana Trench is almost 7 miles deep. Mount Everest would fit inside it.' },
    // https://science.nasa.gov/jupiter/jupiter-moons/europa/europa-facts/
    { id: '55-2', question: 'Which icy moon of Jupiter probably has a salty ocean under its surface?', options: ['Phobos', 'Deimos', 'Io', 'Europa'], correctIndex: 3, fact: 'NASA says Europa\'s hidden ocean may hold twice as much water as all of Earth\'s oceans.' },
    // https://www.nasa.gov/missions/station/iss-research/nasa-achieves-water-recovery-milestone-on-international-space-station/
    { id: '55-3', question: 'What does the International Space Station turn into clean drinking water?', options: ['Moon rocks', 'Rocket fuel', 'Sweat and urine', 'Space dust'], correctIndex: 2, fact: 'The space station even collects moisture from the crew\'s breath and recycles it.' },
    // https://metrocouncil.org/Wastewater-Water/Planning/Wastewater/What-Not-To-Flush/Educators.aspx
    { id: '55-4', isAboutBoss: true, question: 'What sticks together in a sewer and turns into a blockage like Big Greasy?', options: ['Soap bubbles', 'Grease and wet wipes', 'Rain and snow', 'Toilet paper'], correctIndex: 1, fact: 'Wipes go in the trash, even the ones that say flushable. Let grease cool in a can, and throw that away too.' },
  ],
}

/** A level's questions. Bonus runs have none. */
export const getQuestions = (levelId: number): readonly TriviaQuestion[] => trivia[levelId] ?? []

const IDS = new Set(Object.values(trivia).flat().map(({ id }) => id))
export const QUESTION_COUNT = IDS.size
export const isQuestion = (id: unknown): id is string => typeof id === 'string' && IDS.has(id)

/** One the player hasn't answered yet, starting with what they have just been through, or once they know them all, each in turn. */
export function pickQuestion(levelId: number, answered: readonly string[], turn: number): TriviaQuestion | undefined {
  const questions = getQuestions(levelId)
  const left = questions.filter(({ id }) => !answered.includes(id))
  return left.find(({ isAboutBoss }) => isAboutBoss) ?? left[0] ?? questions[turn % questions.length]
}

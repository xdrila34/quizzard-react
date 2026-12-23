import type { CodingCourse } from './types';

export const SAMPLE_QUIZ_CSV = [
  'question,option_a,option_b,option_c,option_d,correct_answer,explanation',
  '"What is the capital city of France?","Berlin","Madrid","Paris","Rome","C","Paris is the capital and largest city of France."',
  '"Which planet is commonly known as the ""Red Planet""?","Venus","Mars","Jupiter","Saturn","B","Mars has iron oxide (rust) on its surface, giving it a reddish appearance."',
  '"In web development, what does HTTP stand for?","HyperText Transfer Protocol","High Transmission Text Process","Hyperlink Terminal Transport Path","Host Transfer Text Protocol","A","HTTP stands for HyperText Transfer Protocol, the foundation of data communication on the Web."',
  '"Which gas makes up approximately 78% of Earth\'s atmosphere?","Oxygen","Carbon Dioxide","Argon","Nitrogen","D","Earth\'s atmosphere is composed of about 78% nitrogen, 21% oxygen, and 1% other gases."',
  '"How many sides does a regular hexagon have?","5","6","7","8","B","A hexagon is a six-sided polygon; ""hex"" comes from the Greek word for six."',
].join('\n');

export const SAMPLE_FLASHCARDS_CSV = [
  'front,back,hint',
  '"Photosynthesis","The process by which green plants convert sunlight, water, and carbon dioxide into glucose and oxygen.","Happens inside chloroplasts"',
  '"HTTP Status 404","Not Found — the requested resource could not be located on the server.","Client error in the 4xx range"',
  '"Newton\'s Second Law","Force equals mass multiplied by acceleration (F = m × a).","Relates F, m, and a"',
  '"Big O of Binary Search","O(log n) in the worst and average cases on a sorted array.","Halves the search space each step"',
  '"Mitochondria","Organelle responsible for generating most of the cell\'s ATP via cellular respiration.","Known as the ""powerhouse"" of the cell"',
].join('\n');

export const SEED_COURSES: CodingCourse[] = [
  {
    id: 'python-basics',
    title: 'Python Basics',
    description:
      'Master Python fundamentals across 10 guided lessons—learn each worked example first, review the task, and verify your understanding.',
    language: 'python',
    emoji: '🐍',
    lessonCount: 10,
    lessons: [
      {
        id: 'lesson-1-print-and-strings',
        courseId: 'python-basics',
        order: 1,
        title: 'Print & Greeting Strings',
        explanation:
          'In Python, print() displays output to the console, while return sends a value back from a function so it can be reused or tested.\n\nCombine text cleanly using f-strings like f"Hello, {name}!".',
        exampleCode:
          'name = "Ada"\ngreeting = f"Hello, {name}!"\nprint(greeting)\nprint("Welcome to Python Basics!")',
        task: 'Write greet(name) that prints "Greeting " + name and returns "Hello, <name>!".',
        starterCode: 'def greet(name):\n    # Print a message and return "Hello, <name>!"\n    pass',
        functionName: 'greet',
        tests: [
          { args: ['Ada'], expected: 'Hello, Ada!' },
          { args: ['Drilon'], expected: 'Hello, Drilon!' },
          { args: ['World'], expected: 'Hello, World!' },
        ],
        hint: 'Use an f-string: return f"Hello, {name}!" after print(f"Greeting {name}").',
        solution: 'def greet(name):\n    print(f"Greeting {name}")\n    return f"Hello, {name}!"',
        language: 'python',
      },
      {
        id: 'lesson-2-variables-and-math',
        courseId: 'python-basics',
        order: 2,
        title: 'Variables & Arithmetic',
        explanation:
          'Variables store values using =. Python supports +, -, *, / (float division), and ** (exponentiation).',
        exampleCode:
          'width = 6\nheight = 4\narea = width * height\nperimeter = 2 * (width + height)\nprint(f"Area: {area}, Perimeter: {perimeter}")',
        task: 'Write rectangle_area(width, height) that stores the product in a variable and returns the area.',
        starterCode: 'def rectangle_area(width, height):\n    pass',
        functionName: 'rectangle_area',
        tests: [
          { args: [5, 3], expected: 15 },
          { args: [10, 4], expected: 40 },
          { args: [2.5, 4], expected: 10 },
        ],
        hint: 'Multiply width * height and return the variable.',
        solution: 'def rectangle_area(width, height):\n    area = width * height\n    return area',
        language: 'python',
      },
      {
        id: 'lesson-3-functions',
        courseId: 'python-basics',
        order: 3,
        title: 'Functions & Formulas',
        explanation:
          'Functions package reusable logic with def and parameters. Converting Celsius to Fahrenheit uses F = (c * 9 / 5) + 32.',
        exampleCode: 'def double(n):\n    return n * 2\n\nprint("double(7) =", double(7))',
        task: 'Write celsius_to_fahrenheit(c) returning the Fahrenheit temperature.',
        starterCode: 'def celsius_to_fahrenheit(c):\n    pass',
        functionName: 'celsius_to_fahrenheit',
        tests: [
          { args: [0], expected: 32 },
          { args: [100], expected: 212 },
          { args: [-40], expected: -40 },
        ],
        hint: 'Use return (c * 9 / 5) + 32.',
        solution: 'def celsius_to_fahrenheit(c):\n    return (c * 9 / 5) + 32',
        language: 'python',
      },
      {
        id: 'lesson-4-conditionals',
        courseId: 'python-basics',
        order: 4,
        title: 'Conditionals (if / elif / else)',
        explanation:
          'Python checks if first, then each elif in order, and finally else if no earlier condition matched.',
        exampleCode:
          'temperature = 24\nif temperature >= 30:\n    print("Hot")\nelif temperature >= 18:\n    print("Pleasant")\nelse:\n    print("Cold")',
        task: 'Write classify_score(score) returning "Excellent" (>= 90), "Pass" (>= 60), or "Retry" (< 60).',
        starterCode: 'def classify_score(score):\n    pass',
        functionName: 'classify_score',
        tests: [
          { args: [95], expected: 'Excellent' },
          { args: [75], expected: 'Pass' },
          { args: [42], expected: 'Retry' },
        ],
        hint: 'Check >= 90 first, then elif score >= 60, then else.',
        solution:
          'def classify_score(score):\n    if score >= 90:\n        return "Excellent"\n    elif score >= 60:\n        return "Pass"\n    else:\n        return "Retry"',
        language: 'python',
      },
      {
        id: 'lesson-5-loops',
        courseId: 'python-basics',
        order: 5,
        title: 'Loops & Lists',
        explanation:
          'A for loop visits each item in a list. Use an accumulator starting at 0 and modulo (% 2 == 0) to detect even numbers.',
        exampleCode:
          'numbers = [3, 6, 9, 12]\ntotal = 0\nfor n in numbers:\n    total += n\nprint("Total:", total)',
        task: 'Write sum_even(numbers) returning the sum of all even integers in the list.',
        starterCode: 'def sum_even(numbers):\n    pass',
        functionName: 'sum_even',
        tests: [
          { args: [[1, 2, 3, 4, 5, 6]], expected: 12 },
          { args: [[10, 15, 20]], expected: 30 },
          { args: [[1, 3, 5]], expected: 0 },
        ],
        hint: 'Add n to total only when n % 2 == 0.',
        solution:
          'def sum_even(numbers):\n    total = 0\n    for n in numbers:\n        if n % 2 == 0:\n            total += n\n    return total',
        language: 'python',
      },
      {
        id: 'lesson-6-string-methods',
        courseId: 'python-basics',
        order: 6,
        title: 'String Methods & Cleaning Text',
        explanation:
          'Strings support chaining methods like .strip(), .lower(), and .replace(old, new) to clean text cleanly.',
        exampleCode:
          'raw_title = "   Python 101 Course  "\nslug = raw_title.strip().lower().replace(" ", "-")\nprint(slug)',
        task: 'Write clean_username(raw) that trims spaces, lowercases, and replaces spaces with "_".',
        starterCode: 'def clean_username(raw):\n    pass',
        functionName: 'clean_username',
        tests: [
          { args: ['  Ada Lovelace  '], expected: 'ada_lovelace' },
          { args: ['Drilon L'], expected: 'drilon_l' },
        ],
        hint: 'Chain raw.strip().lower().replace(" ", "_").',
        solution: 'def clean_username(raw):\n    return raw.strip().lower().replace(" ", "_")',
        language: 'python',
      },
      {
        id: 'lesson-7-lists-indexing',
        courseId: 'python-basics',
        order: 7,
        title: 'Lists, Indexing & Edge Cases',
        explanation:
          'Lists are 0-indexed and support negative indexing (items[-1]). Guard against empty lists to avoid IndexError.',
        exampleCode:
          'colors = ["purple", "indigo", "gold"]\nprint("First:", colors[0])\nprint("Last:", colors[-1])',
        task: 'Write first_and_last(items) returning [first, last], or [] if empty.',
        starterCode: 'def first_and_last(items):\n    pass',
        functionName: 'first_and_last',
        tests: [
          { args: [[10, 20, 30, 40]], expected: [10, 40] },
          { args: [[]], expected: [] },
        ],
        hint: 'If not items: return [], otherwise return [items[0], items[-1]].',
        solution:
          'def first_and_last(items):\n    if not items:\n        return []\n    return [items[0], items[-1]]',
        language: 'python',
      },
      {
        id: 'lesson-8-dictionaries',
        courseId: 'python-basics',
        order: 8,
        title: 'Dictionaries & Counting Frequencies',
        explanation:
          'Dictionaries map keys to values. Count items with counts[key] = counts.get(key, 0) + 1.',
        exampleCode:
          'votes = ["yes", "no", "yes"]\ntally = {}\nfor v in votes:\n    tally[v] = tally.get(v, 0) + 1\nprint(tally)',
        task: 'Write count_words(words) returning a dict of word frequencies.',
        starterCode: 'def count_words(words):\n    pass',
        functionName: 'count_words',
        tests: [{ args: [['py', 'js', 'py']], expected: { py: 2, js: 1 } }],
        hint: 'Loop for w in words and update counts[w] = counts.get(w, 0) + 1.',
        solution:
          'def count_words(words):\n    counts = {}\n    for w in words:\n        counts[w] = counts.get(w, 0) + 1\n    return counts',
        language: 'python',
      },
      {
        id: 'lesson-9-while-loops',
        courseId: 'python-basics',
        order: 9,
        title: 'While Loops & Factorial',
        explanation:
          'while loops repeat as long as a condition holds true. Factorial n! multiplies integers from 1 to n (0! = 1).',
        exampleCode:
          'countdown = 4\nwhile countdown > 0:\n    print("T-minus", countdown)\n    countdown -= 1',
        task: 'Write factorial(n) computing n! with a loop.',
        starterCode: 'def factorial(n):\n    pass',
        functionName: 'factorial',
        tests: [
          { args: [0], expected: 1 },
          { args: [5], expected: 120 },
        ],
        hint: 'Start result = 1, current = 2, multiply while current <= n.',
        solution:
          'def factorial(n):\n    result = 1\n    current = 2\n    while current <= n:\n        result *= current\n        current += 1\n    return result',
        language: 'python',
      },
      {
        id: 'lesson-10-list-comprehensions',
        courseId: 'python-basics',
        order: 10,
        title: 'List Comprehensions & Filtering',
        explanation:
          'Build filtered and transformed lists in one expressive line: [expr for item in items if cond].',
        exampleCode:
          'nums = [1, 2, 3, 4, 5, 6]\ndoubled_evens = [n * 2 for n in nums if n % 2 == 0]\nprint(doubled_evens)',
        task: 'Write square_positives(numbers) returning squares of all numbers > 0.',
        starterCode: 'def square_positives(numbers):\n    pass',
        functionName: 'square_positives',
        tests: [{ args: [[-3, 0, 2, 4]], expected: [4, 16] }],
        hint: 'Use [n * n for n in numbers if n > 0].',
        solution: 'def square_positives(numbers):\n    return [n * n for n in numbers if n > 0]',
        language: 'python',
      },
    ],
  },
  {
    id: 'javascript-essentials',
    title: 'JavaScript Essentials',
    description:
      'Learn modern JavaScript across 6 hands-on lessons—template literals, functions, conditionals, arrays, and objects.',
    language: 'javascript',
    emoji: '⚡',
    lessonCount: 6,
    lessons: [
      {
        id: 'js-1-template-literals',
        courseId: 'javascript-essentials',
        order: 1,
        title: 'Template Literals & Console Output',
        explanation:
          'Template literals use backticks (`) and ${...} to embed variables cleanly inside strings.',
        exampleCode: 'const user = "Luna";\nconst msg = `Welcome back, ${user}!`;\nconsole.log(msg);',
        task: 'Write greetUser(name) logging a greeting and returning "Hello, <name>!".',
        starterCode: 'function greetUser(name) {\n  // TODO\n}',
        functionName: 'greetUser',
        tests: [
          { args: ['Luna'], expected: 'Hello, Luna!' },
          { args: ['Arben'], expected: 'Hello, Arben!' },
        ],
        hint: 'Return `Hello, ${name}!` after console.log.',
        solution:
          'function greetUser(name) {\n  const msg = `Hello, ${name}!`;\n  console.log(msg);\n  return msg;\n}',
        language: 'javascript',
      },
      {
        id: 'js-2-variables-math',
        courseId: 'javascript-essentials',
        order: 2,
        title: 'Variables, const & Math',
        explanation:
          'Prefer const for values that do not change and let for mutable variables. Use Math.PI for circle math.',
        exampleCode: 'const side = 5;\nconst squareArea = side ** 2;\nconsole.log(squareArea);',
        task: 'Write circleArea(radius) returning area rounded to 2 decimal places.',
        starterCode: 'function circleArea(radius) {\n  // TODO\n}',
        functionName: 'circleArea',
        tests: [
          { args: [1], expected: 3.14 },
          { args: [3], expected: 28.27 },
        ],
        hint: 'Return Number((Math.PI * radius * radius).toFixed(2)).',
        solution:
          'function circleArea(radius) {\n  const area = Math.PI * radius * radius;\n  return Number(area.toFixed(2));\n}',
        language: 'javascript',
      },
      {
        id: 'js-3-booleans-functions',
        courseId: 'javascript-essentials',
        order: 3,
        title: 'Booleans & Modulo Checks',
        explanation: 'Strict equality === returns a boolean. Check even integers with n % 2 === 0.',
        exampleCode: 'function isPositive(n) {\n  return n > 0;\n}',
        task: 'Write isEven(n) returning true when n is divisible by 2.',
        starterCode: 'function isEven(n) {\n  // TODO\n}',
        functionName: 'isEven',
        tests: [
          { args: [4], expected: true },
          { args: [7], expected: false },
        ],
        hint: 'Return n % 2 === 0 directly.',
        solution: 'function isEven(n) {\n  return n % 2 === 0;\n}',
        language: 'javascript',
      },
      {
        id: 'js-4-conditionals',
        courseId: 'javascript-essentials',
        order: 4,
        title: 'Conditionals (if / else if / else)',
        explanation: 'Order threshold checks cleanly from smallest to largest.',
        exampleCode:
          'function weatherAdvice(temp) {\n  if (temp < 10) return "Wear a coat";\n  if (temp < 22) return "Light jacket";\n  return "T-shirt weather";\n}',
        task: 'Write ticketPrice(age): 0 if < 6, 10 if < 18 or >= 65, else 20.',
        starterCode: 'function ticketPrice(age) {\n  // TODO\n}',
        functionName: 'ticketPrice',
        tests: [
          { args: [4], expected: 0 },
          { args: [12], expected: 10 },
          { args: [30], expected: 20 },
          { args: [65], expected: 10 },
        ],
        hint: 'Check age < 6, then age < 18 || age >= 65, else 20.',
        solution:
          'function ticketPrice(age) {\n  if (age < 6) return 0;\n  if (age < 18 || age >= 65) return 10;\n  return 20;\n}',
        language: 'javascript',
      },
      {
        id: 'js-5-arrays-loops',
        courseId: 'javascript-essentials',
        order: 5,
        title: 'Arrays & for...of Loops',
        explanation: 'for (const item of array) iterates cleanly over every element.',
        exampleCode:
          'const scores = [10, 20, 30];\nlet sum = 0;\nfor (const s of scores) sum += s;',
        task: 'Write sumArray(numbers) returning the total sum (0 for empty array).',
        starterCode: 'function sumArray(numbers) {\n  // TODO\n}',
        functionName: 'sumArray',
        tests: [
          { args: [[1, 2, 3, 4]], expected: 10 },
          { args: [[]], expected: 0 },
        ],
        hint: 'Accumulate let total = 0 inside a for...of loop.',
        solution:
          'function sumArray(numbers) {\n  let total = 0;\n  for (const n of numbers) total += n;\n  return total;\n}',
        language: 'javascript',
      },
      {
        id: 'js-6-objects-filtering',
        courseId: 'javascript-essentials',
        order: 6,
        title: 'Arrays of Objects & Filtering',
        explanation: 'Access object properties with dot notation inside .filter(...).',
        exampleCode:
          'const items = [{ price: 5 }, { price: 18 }];\nconst expensive = items.filter((item) => item.price >= 15);',
        task: 'Write countPassing(students) returning count with score >= 60.',
        starterCode: 'function countPassing(students) {\n  // TODO\n}',
        functionName: 'countPassing',
        tests: [
          {
            args: [
              [
                { name: 'A', score: 80 },
                { name: 'B', score: 55 },
                { name: 'C', score: 60 },
              ],
            ],
            expected: 2,
          },
        ],
        hint: 'Use students.filter((s) => s.score >= 60).length.',
        solution:
          'function countPassing(students) {\n  return students.filter((s) => s.score >= 60).length;\n}',
        language: 'javascript',
      },
    ],
  },
];

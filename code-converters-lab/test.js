const fs = require('fs');
const path = require('path');
const code = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');

// Mock browser environment for app.js parsing
global.localStorage = {
  getItem: () => null,
  setItem: () => null
};
global.document = {
  addEventListener: () => null,
  documentElement: {
    getAttribute: () => 'dark',
    setAttribute: () => null
  },
  getElementById: () => null,
  querySelectorAll: () => []
};
global.window = {
  addEventListener: () => null
};

try {
  eval(code);
  console.log("app.js parsed successfully! Running logic converter checks...");
  
  // Test Level 1: BCD to Excess-3
  console.log("Testing Level 1: BCD to Excess-3...");
  const l1_test = runLevelLogic(1, [0, 1, 0, 1]); // BCD 5
  console.log("BCD 5 (0101) -> Excess-3:", l1_test.join('')); // Should be 8 (1000)
  if (l1_test.join('') !== '1000') throw new Error("Level 1 logic error!");

  // Test Level 2: Binary to Gray
  console.log("Testing Level 2: Binary to Gray...");
  const l2_test = runLevelLogic(2, [1, 1, 0, 0]); // Bin 12
  console.log("Bin 12 (1100) -> Gray:", l2_test.join('')); // 1010
  if (l2_test.join('') !== '1010') throw new Error("Level 2 logic error!");

  // Test Level 3: Gray to Binary
  console.log("Testing Level 3: Gray to Binary...");
  const l3_test = runLevelLogic(3, [1, 0, 1, 0]); // Gray 1010
  console.log("Gray 1010 -> Binary:", l3_test.join('')); // 12 (1100)
  if (l3_test.join('') !== '1100') throw new Error("Level 3 logic error!");

  // Test Level 4: Excess-3 to BCD
  console.log("Testing Level 4: Excess-3 to BCD...");
  const l4_test = runLevelLogic(4, [1, 1, 0, 0]); // Excess-3 12
  console.log("Excess-3 12 (1100) -> BCD:", l4_test.join('')); // 9 (1001)
  if (l4_test.join('') !== '1001') throw new Error("Level 4 logic error!");

  console.log("All converter logic verification tests PASSED!");
} catch (e) {
  console.error("Test failed with error:", e);
  process.exit(1);
}

type TestCase = {
  name: string;
  run: () => void | Promise<void>;
};

const tests: TestCase[] = [];

export function test(name: string, run: () => void | Promise<void>) {
  tests.push({ name, run });
}

export async function runAllTests() {
  let passed = 0;
  let failed = 0;

  for (const currentTest of tests) {
    try {
      await currentTest.run();
      passed += 1;
      console.log(`PASS ${currentTest.name}`);
    } catch (error) {
      failed += 1;
      console.error(`FAIL ${currentTest.name}`);
      console.error(error);
    }
  }

  console.log(`\nResumen: ${passed} OK, ${failed} KO, ${tests.length} total`);

  if (failed > 0) {
    process.exitCode = 1;
  }
}

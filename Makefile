ts_check:
	npx tsc --noEmit

lint:
	npx eslint src test

test:
	npx jest --watchAll

test_coverage:
	npx jest --coverage

test_badge: test_coverage
	npx jest-coverage-badges

clean:
	rm -rf dist;

build: clean
	npx tsc

publish: clean test_badge lint ts_check build
	npm publish --access public;
	make clean;

ci: lint ts_check test_coverage build

.PHONY: test
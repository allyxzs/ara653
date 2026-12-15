.PHONY: build test demo grafico serve assets check clean

build:
	./bin/ara653 --version

test:
	node --test tests/*.test.ts

demo:
	./bin/ara653 demo

grafico:
	./bin/ara653 grafico > assets/grafico.svg

serve:
	./bin/ara653 serve

assets:
	python3 tools/make_assets.py

check: test
	./bin/ara653 grafico > /tmp/ara653-grafico-check.svg
	diff assets/grafico.svg /tmp/ara653-grafico-check.svg
	./bin/ara653 demo > /dev/null
	./bin/ara653 lote exemplo/lote.json --para markdown > /dev/null

clean:
	rm -rf node_modules dist

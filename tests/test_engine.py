"""Runs the engine tests in JavaScriptCore, which ships with macOS, or in Node if it is installed."""
import pathlib
import shutil
import subprocess

import pytest

ROOT = pathlib.Path(__file__).resolve().parents[1]
JSC = pathlib.Path("/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc")
FILES = ["public/engine.js", "public/catalogue.js", "tests/engine.test.js"]


def test_engine():
    if JSC.exists():
        command = [str(JSC), *FILES]
    elif shutil.which("node"):
        code = "var print=console.log,quit=process.exit;" + "".join((ROOT / f).read_text(encoding="utf-8") + "\n" for f in FILES)
        command = ["node", "-e", code]
    else:
        pytest.skip("no JavaScript engine found")
    run = subprocess.run(command, cwd=ROOT, capture_output=True, text=True)
    assert run.returncode == 0 and "failed 0" in run.stdout, run.stdout + run.stderr

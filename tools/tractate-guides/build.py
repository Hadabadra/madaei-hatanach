# -*- coding: utf-8 -*-
"""python3 tools/tractate-guides/build.py <id> [<id>...]  — ר' lib.py"""
import importlib.util, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib

for gid in sys.argv[1:]:
    p = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'specs', gid + '.py')
    spec_mod = importlib.util.spec_from_file_location('spec_' + gid, p)
    m = importlib.util.module_from_spec(spec_mod)
    spec_mod.loader.exec_module(m)
    lib.build(m)

#!/usr/bin/env python3
"""prism-toon-studio launcher: python t2d.py <command> <project> [options]  (python t2d.py --help)"""
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))

if not os.environ.get('_T2D_REEXEC'):
    try:
        import skia  # noqa: F401
        import cairo  # noqa: F401
    except ImportError:
        for cand in (
            os.path.join(HERE, '.venv', 'Scripts', 'python.exe'),
            os.path.join(HERE, '.venv', 'bin', 'python'),
            os.path.join(os.path.dirname(HERE), 'toon2d-shorts', '.venv', 'Scripts', 'python.exe'),
            r'python3',
        ):
            if os.path.exists(cand) and os.path.abspath(cand) != os.path.abspath(sys.executable):
                env = dict(os.environ, _T2D_REEXEC='1')
                sys.exit(subprocess.call([cand, os.path.abspath(__file__)] + sys.argv[1:], env=env))

sys.path.insert(0, HERE)
if os.path.isdir(os.path.join(HERE, '.deps')):
    sys.path.insert(0, os.path.join(HERE, '.deps'))

from toon2d.cli import main

if __name__ == '__main__':
    sys.exit(main())

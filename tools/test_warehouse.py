import sys
import unittest
from pathlib import Path

from warehouse import Case, audit, parse, run

ENGINE = Path(sys.argv.pop(1)).resolve()
CASE = Case(["...", "..."], [(0, 0), (2, 0)], [(2, 0), (0, 0)])


class WarehouseTests(unittest.TestCase):
    def test_rejects_bad_header_and_duplicates(self):
        grid = "type octile\nheight 2\nwidth 3\nmap\n...\n.T."
        row = "0 a.map 3 2 0 0 2 0 2"
        data = f"version 1\n{row}\n{row}"
        self.assertEqual(parse(grid, data, "a.map", 1).rows[1], ".#.")
        for invalid in (grid.replace("3", "4"), grid.replace("T", "?"), grid):
            with self.assertRaises(ValueError):
                parse(invalid, data, "a.map", 2)

    def test_conflicts_and_incomplete_paths(self):
        self.assertEqual(audit(CASE, [[(1, 0)], [(2, 0), (1, 0)]])["vertex"], 1)
        self.assertEqual(audit(CASE, [[(1, 0), (2, 0)], [(1, 0), (0, 0)]])["vertex"], 1)
        self.assertEqual(audit(CASE, [[(1, 0), (2, 0)], [(2, 0), (1, 0)]])["swaps"], 1)
        self.assertEqual(audit(CASE, [[], []])["status"], "incomplete")
        self.assertEqual(audit(CASE, [[(0, 0)] * 20, []])["stalls"], 1)
        for paths in ([], [[(2, 0)], []], [[(-1, 0)], []]):
            with self.assertRaises(ValueError):
                audit(CASE, paths)

    def test_real_repair_avoids_closure(self):
        case = Case(CASE.rows, [(0, 0)], [(2, 0)])
        clean, paths = run([str(ENGINE)], case, "global", [], 15)
        self.assertEqual(clean["makespan"], 2)
        closed = case.close((1, 0))
        with self.assertRaises(ValueError):
            audit(closed, paths)
        for planner in ("local", "global"):
            result, _ = run([str(ENGINE)], closed, planner, paths, 15)
            self.assertEqual(result["status"], "solved")
            self.assertEqual(result["makespan"], 4)
            self.assertGreater(result["expansions"], 0)

    def test_timeout_and_crash_never_solve(self):
        for code, expected in (("import time; time.sleep(5)", "timeout"), ("exit(2)", "error")):
            result, _ = run([sys.executable, "-c", code], CASE, "global", [], 1 if expected == "timeout" else 15)
            self.assertEqual(result["status"], expected)
            self.assertIsNone(result["makespan"])


if __name__ == "__main__":
    unittest.main()

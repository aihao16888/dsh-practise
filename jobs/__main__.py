"""命令行运行岗位研究，默认执行两组离线对照。"""
import argparse

from jobs.runner import DEFAULT_ROLE, execute
from real_loop import api_key


def experiment(args, first=None, key=None):
    record, _ = execute(city=args.city, years=args.years, target=args.target, role=args.role,
                        model=args.model, first=first, key=key)
    return record["verified"]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true", help="调用收费的官方模型、搜索和网页读取 API")
    parser.add_argument("--city", default="深圳")
    parser.add_argument("--role", default=DEFAULT_ROLE)
    parser.add_argument("--years", type=int, help="可选，按个人年限精确匹配。默认找最低经验要求低于 5 年的岗位")
    parser.add_argument("--target", type=int, choices=range(1, 6), default=5, help="期望入选的岗位数（1 到 5）")
    parser.add_argument("--model", default="deepseek-flash")
    args = parser.parse_args()
    if args.live:
        key = api_key()
        if not key:
            parser.error("请先在本地设置 DEEPSEEK_API_KEY，或写入项目根目录 .env")
        if not args.city.strip() or not args.role.strip() or (args.years is not None and args.years < 0):
            parser.error("请检查城市、岗位和工作年限")
        return experiment(args, key=key)
    from jobs.offline import CAMPUS, SOCIAL
    return all([experiment(args, SOCIAL), experiment(args, CAMPUS)])


if __name__ == "__main__":
    raise SystemExit(0 if main() else 1)

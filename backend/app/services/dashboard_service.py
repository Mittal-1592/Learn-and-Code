
from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo

from backend.app.repositories.dashboard_repository import (
    DashboardRepository
)


class DashboardService:

    def __init__(self, repository: DashboardRepository):
        self.repository = repository

    def get_overview(self) -> dict:

        india_timezone = ZoneInfo("Asia/Kolkata")
        utc_timezone = ZoneInfo("UTC")

        now = datetime.now(india_timezone)

        # Today's date boundaries
        today_start = datetime.combine(
            now.date(),
            time.min,
            tzinfo=india_timezone
        )

        tomorrow_start = today_start + timedelta(days=1)

        # Current week's boundaries (Monday to next Monday)
        week_start = today_start - timedelta(days=now.weekday())
        next_week_start = week_start + timedelta(days=7)

        # Current month's boundaries
        month_start = today_start.replace(day=1)

        if now.month == 12:
            next_month_start = month_start.replace(
                year=now.year + 1,
                month=1
            )
        else:
            next_month_start = month_start.replace(
                month=now.month + 1
            )

        # Convert local date boundaries to UTC for MongoDB queries
        today_start_utc = today_start.astimezone(utc_timezone)
        tomorrow_start_utc = tomorrow_start.astimezone(utc_timezone)

        week_start_utc = week_start.astimezone(utc_timezone)
        next_week_start_utc = next_week_start.astimezone(
            utc_timezone
        )

        month_start_utc = month_start.astimezone(utc_timezone)
        next_month_start_utc = next_month_start.astimezone(
            utc_timezone
        )

        lifetime_sales = self.repository._get_sales_totals()

        today_sales = self.repository._get_sales_totals(
            today_start_utc,
            tomorrow_start_utc
        )

        weekly_sales = self.repository._get_sales_totals(
            week_start_utc,
            next_week_start_utc
        )

        monthly_sales = self.repository._get_sales_totals(
            month_start_utc,
            next_month_start_utc
        )

        product_counts = self.repository.get_product_counts()

        return {
            "summary": {
                "total_sales": lifetime_sales["total_sales"],
                "total_orders": lifetime_sales["total_orders"],
                **product_counts
            },
            "sales": {
                "today": today_sales["total_sales"],
                "this_week": weekly_sales["total_sales"],
                "this_month": monthly_sales["total_sales"]
            },
            "inventory_alerts": (
                self.repository.get_inventory_alerts()
            ),
            "top_products": self.repository.get_top_products(),
            "recent_sales": self.repository.get_recent_sales()
        }

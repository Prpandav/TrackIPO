"""
Shared reusable SQLAlchemy query filters.
"""
from datetime import date, timedelta
from sqlalchemy import and_, or_

from app.db.models import IPO


def active_ipo_filter():
    """Return SQLAlchemy filter matching non-archived, non-expired active IPOs."""
    today = date.today()
    listing_cutoff = today - timedelta(days=1)
    allotment_cutoff = today - timedelta(days=2)

    return and_(
        IPO.is_active == True,
        IPO.status != "archived",
        or_(
            and_(IPO.listing_date.isnot(None), IPO.listing_date >= listing_cutoff),
            and_(
                IPO.listing_date.is_(None),
                or_(IPO.allotment_date.is_(None), IPO.allotment_date >= allotment_cutoff),
            ),
        ),
    )

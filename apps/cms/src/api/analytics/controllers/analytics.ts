import type { Core } from '@strapi/strapi';
import {
  extractClientIp,
  detectDevice,
  detectOS,
  lookupIp,
  getCountryFlag,
  SIMULATED_PUBLIC_IPS
} from '../services/analytics';

export default ({ strapi }: { strapi: Core.Strapi }) => ({
  async track(ctx: any) {
    try {
      const body = ctx.request.body || {};
      const userAgent = ctx.request.headers['user-agent'] || body.userAgent || '';
      const clientIp = body.ip || extractClientIp(ctx);
      const device = body.device || detectDevice(userAgent);
      const os = detectOS(userAgent);
      const path = body.path || '/';
      const referrer = body.referrer || ctx.request.headers['referer'] || '';

      const geo = await lookupIp(clientIp);

      const result = await strapi.db.connection('tx_visitor_analytics')
        .insert({
          ip_address: clientIp,
          country_code: geo.country_code,
          country_name: geo.country_name,
          city: geo.city,
          region: geo.region,
          path,
          user_agent: userAgent,
          device,
          os,
          referrer,
          created_at: new Date()
        })
        .returning('*');

      const record = result && result[0] ? result[0] : {};

      ctx.status = 201;
      return ctx.send({
        success: true,
        data: {
          id: record.id,
          ip: clientIp,
          country: geo.country_name,
          country_code: geo.country_code,
          flag: getCountryFlag(geo.country_code),
          city: geo.city,
          os,
          device
        }
      });
    } catch (err: any) {
      console.error('Error in analytics track:', err);
      ctx.status = 500;
      return ctx.send({ success: false, error: err.message });
    }
  },

  async stats(ctx: any) {
    try {
      const timeRange = ctx.query.timeRange || 'all';
      let dateFilter: Date | null = null;
      const now = new Date();

      if (timeRange === 'today') {
        dateFilter = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      } else if (timeRange === '7d') {
        dateFilter = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      } else if (timeRange === '30d') {
        dateFilter = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      }

      const applyDate = (qb: any) => {
        if (dateFilter) {
          qb.where('created_at', '>=', dateFilter);
        }
      };

      // 1. Total Visits
      const totalVisitsRes = await strapi.db.connection('tx_visitor_analytics')
        .modify(applyDate)
        .count('* as count')
        .first();
      const totalVisits = Number(totalVisitsRes?.count || 0);

      // 2. Unique Visitors (by distinct IP)
      const uniqueVisitsRes = await strapi.db.connection('tx_visitor_analytics')
        .modify(applyDate)
        .countDistinct('ip_address as count')
        .first();
      const uniqueVisitors = Number(uniqueVisitsRes?.count || 0);

      // 3. Country Breakdown
      const countriesQuery = await strapi.db.connection('tx_visitor_analytics')
        .modify(applyDate)
        .select('country_code', 'country_name')
        .count('* as total_visits')
        .countDistinct('ip_address as unique_visitors')
        .groupBy('country_code', 'country_name')
        .orderBy('total_visits', 'desc');

      const countries = countriesQuery.map((c: any) => {
        const total = Number(c.total_visits);
        const percentage = totalVisits > 0 ? ((total / totalVisits) * 100).toFixed(1) : '0.0';
        return {
          country_code: c.country_code,
          country_name: c.country_name,
          total_visits: total,
          unique_visitors: Number(c.unique_visitors),
          flag: getCountryFlag(c.country_code),
          percentage
        };
      });

      // 4. Top Visited Pages
      const topPagesQuery = await strapi.db.connection('tx_visitor_analytics')
        .modify(applyDate)
        .select('path')
        .count('* as visits')
        .countDistinct('ip_address as unique_visitors')
        .groupBy('path')
        .orderBy('visits', 'desc')
        .limit(10);

      const topPages = topPagesQuery.map((p: any) => ({
        path: p.path,
        visits: Number(p.visits),
        unique_visitors: Number(p.unique_visitors)
      }));

      // 5. Device Distribution
      const devicesQuery = await strapi.db.connection('tx_visitor_analytics')
        .modify(applyDate)
        .select('device')
        .count('* as count')
        .groupBy('device')
        .orderBy('count', 'desc');

      const devices = devicesQuery.map((d: any) => ({
        device: d.device || 'Desktop',
        count: Number(d.count)
      }));

      // 6. Operating System Breakdown
      const osQuery = await strapi.db.connection('tx_visitor_analytics')
        .modify(applyDate)
        .select('os')
        .count('* as count')
        .groupBy('os')
        .orderBy('count', 'desc');

      const operatingSystems = osQuery.map((o: any) => ({
        os: o.os || 'Other',
        count: Number(o.count)
      }));

      // 7. Timeline (daily histogram for the last 7 days)
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const timelineQuery = await strapi.db.connection('tx_visitor_analytics')
        .where('created_at', '>=', sevenDaysAgo)
        .select(strapi.db.connection.raw("TO_CHAR(created_at, 'YYYY-MM-DD') as date"))
        .count('* as total_visits')
        .countDistinct('ip_address as unique_visitors')
        .groupByRaw("TO_CHAR(created_at, 'YYYY-MM-DD')")
        .orderBy('date', 'asc');

      const timeline = timelineQuery.map((t: any) => ({
        date: t.date,
        total_visits: Number(t.total_visits),
        unique_visitors: Number(t.unique_visitors)
      }));

      // 8. Recent 50 Visits Stream
      const recentQuery = await strapi.db.connection('tx_visitor_analytics')
        .modify(applyDate)
        .select('id', 'ip_address', 'country_code', 'country_name', 'city', 'region', 'path', 'device', 'os', 'referrer', 'created_at')
        .orderBy('created_at', 'desc')
        .limit(50);

      const recentVisits = recentQuery.map((v: any) => ({
        ...v,
        flag: getCountryFlag(v.country_code)
      }));

      return ctx.send({
        success: true,
        data: {
          totalVisits,
          uniqueVisitors,
          countries,
          topPages,
          devices,
          operatingSystems,
          timeline,
          recentVisits,
          timeRange,
          geoApiSource: 'ipwho.is'
        }
      });
    } catch (err: any) {
      console.error('Error in analytics stats:', err);
      ctx.status = 500;
      return ctx.send({ success: false, error: err.message });
    }
  },

  async simulate(ctx: any) {
    try {
      const count = Math.min(Number(ctx.request.body?.count || 30), 100);
      const simulatedVisits: any[] = [];
      const now = Date.now();

      const paths = [
        '/',
        '/products',
        '/products?category=Customs',
        '/products?category=Combos',
        '/products?category=Charms',
        '/about',
        '/blog',
        '/contact',
        '/faq',
        '/cart'
      ];

      const userAgents = [
        {
          ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
          device: 'Mobile',
          os: 'iOS'
        },
        {
          ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          device: 'Desktop',
          os: 'Windows'
        },
        {
          ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36',
          device: 'Desktop',
          os: 'macOS'
        },
        {
          ua: 'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.6367.82 Mobile Safari/537.36',
          device: 'Mobile',
          os: 'Android'
        },
        {
          ua: 'Mozilla/5.0 (iPad; CPU OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
          device: 'Tablet',
          os: 'iOS'
        },
        {
          ua: 'Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:125.0) Gecko/20100101 Firefox/125.0',
          device: 'Desktop',
          os: 'Linux'
        }
      ];

      const referrers = [
        'https://www.google.com/',
        'https://www.instagram.com/',
        'https://t.co/',
        'https://twitter.com/',
        'https://www.bing.com/',
        'Direct'
      ];

      // Shuffle and pick
      const shuffledIps = [...SIMULATED_PUBLIC_IPS].sort(() => 0.5 - Math.random());

      for (let i = 0; i < count; i++) {
        const ip = shuffledIps[i % shuffledIps.length];
        const geo = await lookupIp(ip);
        const agent = userAgents[Math.floor(Math.random() * userAgents.length)];
        const path = paths[Math.floor(Math.random() * paths.length)];
        const referrer = referrers[Math.floor(Math.random() * referrers.length)];

        // Random past 7 days timestamp
        const daysAgo = Math.random() * 7;
        const timestamp = new Date(now - daysAgo * 24 * 60 * 60 * 1000);

        simulatedVisits.push({
          ip_address: ip,
          country_code: geo.country_code,
          country_name: geo.country_name,
          city: geo.city,
          region: geo.region,
          path,
          user_agent: agent.ua,
          device: agent.device,
          os: agent.os,
          referrer,
          created_at: timestamp
        });
      }

      await strapi.db.connection('tx_visitor_analytics').insert(simulatedVisits);

      return ctx.send({
        success: true,
        message: `Successfully simulated ${count} visits across global IPs using ipwho.is geolocation.`,
        simulatedCount: count
      });
    } catch (err: any) {
      console.error('Error in analytics simulate:', err);
      ctx.status = 500;
      return ctx.send({ success: false, error: err.message });
    }
  },

  async reset(ctx: any) {
    try {
      await strapi.db.connection.raw('TRUNCATE TABLE tx_visitor_analytics RESTART IDENTITY;');
      return ctx.send({
        success: true,
        message: 'Visitor analytics logs cleared successfully.'
      });
    } catch (err: any) {
      console.error('Error in analytics reset:', err);
      ctx.status = 500;
      return ctx.send({ success: false, error: err.message });
    }
  }
});

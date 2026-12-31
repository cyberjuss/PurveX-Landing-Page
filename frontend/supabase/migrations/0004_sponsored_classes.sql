-- A sponsored class is paid for by a partner (e.g. GovTech pays monthly per
-- student) rather than a free marketing cohort. Its members stay Range Pro with
-- no 12-week expiry while this is true; unset it when the contract ends and the
-- daily sweeps reclaim their labs and Sentinel workspaces on the next run.
alter table academy_classes
  add column if not exists sponsored boolean not null default false;

comment on column academy_classes.sponsored is
  'Partner-paid class: members stay Range Pro with no 12-week expiry while true. Unset when the contract ends.';

-- Rides logged by hand, one row per train actually taken. Unlike
-- `rail_rides.sql`, nothing here is estimated: each row is a line I rode on
-- that date between those two stops.
--
-- Same shape as the generated seed: ids are the SHA-1 of the ride's own values,
-- the formula of `rideId` in `rail/src/rides/sql.ts`, and the insert ends
-- `on conflict (id) do nothing`, so a second push cannot double the log. The
-- cost is that the same stretch on the same line twice in one day needs one of
-- them entered in Studio.
--
-- A ride on a line that a timetable change renumbered is on the line's new id
-- and keeps the ride id it was logged with (`rail/src/rides/renumbered.ts`).

insert into public.rail_rides (id, line_id, ridden_on, from_didok, to_didok) values
  ('f8d99b0f-8fc4-5b55-a3d9-c72517e014b1', 'interlaken-heimwehfluh:FUN-2360', '2006-07-15', '8507349', '8507367'), -- placeholder date, 2000s, the day is not known
  ('ab9044cd-6193-5108-8b75-bc460d6e46a0', 'interlaken-heimwehfluh:FUN-2360', '2006-07-15', '8507367', '8507349'), -- placeholder date, 2000s, the day is not known
  ('95c70a90-ec5c-5e2e-ac2c-63d2ee8571ac', 'harderbahn:FUN-2361', '2007-07-21', '8507368', '8507369'), -- placeholder date, 2000s, the day is not known
  ('47651936-3501-5509-a7d1-cdc0b3dcd559', 'harderbahn:FUN-2361', '2007-07-21', '8507369', '8507368'), -- placeholder date, 2000s, the day is not known
  ('48ed7981-b1ed-5e07-a1f6-00b050dc88bb', 'interlaken-heimwehfluh:FUN-2360', '2008-07-19', '8507349', '8507367'), -- placeholder date, 2000s, the day is not known
  ('4a8a23d4-a1dc-50ed-a100-cf34d27a2b92', 'interlaken-heimwehfluh:FUN-2360', '2008-07-19', '8507367', '8507349'), -- placeholder date, 2000s, the day is not known
  ('e545c9cc-a0ab-5cef-b867-3d3a899c815e', 'brienz-rothorn-bahn-ag:CC-T7', '2009-07-18', '8508350', '8508352'), -- placeholder date, 2000s or 2010s, the day is not known
  ('357baa68-c2e3-5f0b-a19a-3df8679ac041', 'brienz-rothorn-bahn-ag:CC-T7', '2009-07-18', '8508352', '8508350'), -- placeholder date, 2000s or 2010s, the day is not known
  ('758d5a1d-88c0-5dc8-bcf3-7dffa3c816b6', 'fernverkehr:IC1', '2010-06-14', '8507000', '8503000'),
  ('bbcd0422-f74f-56f1-92c6-6e8bb0cc0d6a', 'fernverkehr:IC3', '2010-06-14', '8503000', '8509000'),
  ('b54870b0-c41b-54e1-ab4f-ab2cc4b00616', 'fernverkehr:PE-GEX', '2010-06-14', '8509000', '8515296'),
  ('3d36b4d2-26c5-5cc5-9503-f3549b888744', 'fernverkehr:IC8', '2010-06-14', '8501609', '8507000'),
  ('9cf26b89-6282-5061-82de-eae7c9f7f8c0', 'fernverkehr:IR15', '2010-06-16', '8507000', '8505000'),
  ('9216c412-8133-560a-882e-21032a8584de', 'fernverkehr:IR26', '2010-06-16', '8505000', '8505213'),
  ('5c0d45f8-229e-55ed-a46c-453a407e266e', 'tilo:S20', '2010-06-16', '8505213', '8505400'),
  ('a00ebf05-850e-5d5f-afee-c3cd5f44f98a', 'ferrovie-autolinee-regionali-ticinesi:RE73', '2010-06-16', '8505470', '8505593'),
  ('8f0f2667-2b3f-5512-9c19-b295ef6ab4ab', 's-bahn-bern:RE1', '2010-06-16', '8501950', '8501609'),
  ('0c761b05-11bc-5cea-bdc9-7a215dc0d229', 'fernverkehr:IC8', '2010-06-16', '8501609', '8507000'),
  ('db1e2229-bc51-580e-ad91-72fdc5f62762', 'brienz-rothorn-bahn-ag:CC-T7', '2011-07-16', '8508350', '8508352'), -- placeholder date, 2000s or 2010s, the day is not known
  ('84275044-f9e5-5013-b75a-f9f6c9121dc9', 'brienz-rothorn-bahn-ag:CC-T7', '2011-07-16', '8508352', '8508350'), -- placeholder date, 2000s or 2010s, the day is not known
  ('35d54cfd-df7f-563e-88b3-7d535988c863', 's-bahn-bern:RE12', '2012-05-21', '8507000', '8507290'), -- placeholder date, spring 2012 or so, the day is not known
  ('0fffad87-c0de-5dc8-889f-faf370e8c035', 'montreux-oberland-bernois:R30', '2012-05-21', '8507290', '8507271'), -- placeholder date, spring 2012 or so, the day is not known
  ('d402a8b1-4357-5c0d-8770-4a8334870b9b', 'montreux-oberland-bernois:R30', '2012-05-25', '8507271', '8507290'), -- placeholder date, spring 2012 or so, the day is not known
  ('fd66f243-3fba-5a10-97ac-6d82d189c91b', 's-bahn-bern:RE12', '2012-05-25', '8507290', '8507000'), -- placeholder date, spring 2012 or so, the day is not known
  ('55c1666b-8640-57fc-86c1-dd9fd1e6db3a', 'fernverkehr:IC1', '2012-06-11', '8507000', '8504100'),
  ('1f98d8bf-4c8f-55bf-b5d6-be4d5f2df8cf', 'rer-fribourg:S30', '2012-06-11', '8504100', '8504130'),
  ('78b12977-c130-5ffb-9ed7-295e722e9e7b', 'rer-fribourg:S30', '2012-06-15', '8504130', '8504100'),
  ('878f14d7-d94a-5383-b2b1-035e11342fd7', 'fernverkehr:IC1', '2012-06-15', '8504100', '8507000'),
  ('5e02fcb1-ea0f-5a22-bd11-288d2f67b85f', 'brienz-rothorn-bahn-ag:CC-T7', '2013-07-20', '8508350', '8508352'), -- placeholder date, 2000s or 2010s, the day is not known
  ('457172f0-610a-546f-80b3-a82650a631d5', 'brienz-rothorn-bahn-ag:CC-T7', '2013-07-20', '8508352', '8508350'), -- placeholder date, 2000s or 2010s, the day is not known
  ('d64e0e2c-420b-589e-931e-f34323243384', 'fernverkehr:IC1', '2014-06-16', '8507000', '8501120'),
  ('2b12669a-0ea2-5554-b443-49622fec44e3', 'fernverkehr:IC5', '2014-06-16', '8501120', '8504200'),
  ('a2439612-6bc0-578e-8c5f-da7aa9b08484', 'arc-jurassien:R13', '2014-06-16', '8504200', '8504203'),
  ('c72caf77-e680-5a50-8d7b-67987836cb93', 'arc-jurassien:R13', '2014-06-20', '8504203', '8504200'),
  ('217988fb-cbb0-5a66-bb7d-2e46617c267b', 'fernverkehr:IC5', '2014-06-20', '8504200', '8501120'),
  ('bf83e52a-8c6c-5c29-be6e-bd198bb0bd6b', 'fernverkehr:IC1', '2014-06-20', '8501120', '8507000'),
  ('a0654335-ba60-525f-90b2-2e5d2839e19c', 'fernverkehr:IC1', '2016-06-13', '8507000', '8506302'),
  ('97afaedb-7f8c-5b01-8b20-9cb677a23cd4', 'fernverkehr:IR13', '2016-06-13', '8506302', '8506317'),
  ('1b5c022f-6e68-5e70-87f9-e967d7ccc0cd', 'fernverkehr:IR13', '2016-06-17', '8506317', '8506302'),
  ('e4f7bcb6-20b9-5caf-9b19-84433f813f10', 'fernverkehr:IC1', '2016-06-17', '8506302', '8507000'),
  ('40f29210-ad20-5920-a39c-ec2063b40814', 'fernverkehr:IC1', '2016-09-15', '8507000', '8503000'), -- placeholder date, 2016 or so, the day is not known
  ('19541e8b-3628-5d27-a885-bcdd13b7bc6a', 'fernverkehr:IC:8503000-8503424', '2016-09-15', '8503000', '8503424'), -- placeholder date, 2016 or so, the day is not known
  ('1c769cf7-e63a-588b-807b-5753e4c8fadf', 'fernverkehr:IC:8503000-8503424', '2016-09-15', '8503424', '8503000'), -- placeholder date, 2016 or so, the day is not known
  ('dcc137bd-25e4-56b7-847f-83ccb94ea336', 'fernverkehr:IC1', '2016-09-15', '8503000', '8507000'), -- placeholder date, 2016 or so, the day is not known
  ('0724f287-8fa8-505d-a9db-f6dc6049bc15', 's-bahn-bern:RE5', '2017-03-04', '8507000', '8500207'), -- placeholder date, the day is not known
  ('2aa7ca93-35da-5b67-8f6c-6376bc446d39', 's-bahn-bern:RE5', '2017-03-04', '8500207', '8507000'), -- placeholder date, the day is not known
  ('586112dd-a2da-504c-8a52-8018329b75ef', 's-bahn-bern:S6', '2017-05-13', '8507000', '8507089'), -- placeholder date, neither the year nor the day is known
  ('7b40477d-2fe6-596d-96a0-b04666c3306b', 's-bahn-bern:S6', '2017-05-13', '8507089', '8507000'), -- placeholder date, neither the year nor the day is known
  ('1f735e83-3a9f-5f1e-b111-1e292eb412c3', 's-bahn-bern:S35', '2017-07-15', '8504414', '8504400'), -- placeholder date, summer 2017, the day is not known
  ('b63c63bd-4a71-5fd3-9f4a-19f6560fcdd6', 's-bahn-bern:S35', '2017-07-15', '8504400', '8504414'), -- placeholder date, summer 2017, the day is not known
  ('3ce0ad7b-3787-58a9-8652-dc6b78459a82', 's-bahn-aargau:S14', '2017-08-05', '8502113', '8502165'), -- placeholder date, the day is not known
  ('e8b8dcce-dd83-5bc9-b838-978988714263', 's-bahn-bern:S5', '2017-08-17', '8507000', '8504128'),
  ('154f65fe-4feb-5ac2-ab3e-6609d3991b98', 's-bahn-bern:S5', '2017-08-17', '8504128', '8507000'),
  ('300489b5-36fa-59ba-a195-ad84f7d646ca', 's-bahn-bern:S8', '2017-10-07', '8507000', '8508059'), -- placeholder date, the day is not known
  ('bdd7fe4c-b7d3-5ae4-81ed-05c108f06b26', 's-bahn-bern:S8', '2017-10-07', '8508059', '8507000'), -- placeholder date, the day is not known
  ('850617c9-5870-5372-9fa6-0ca64b895a2d', 's-bahn-bern:S4', '2017-11-24', '8507100', '8508207'),
  ('ab733d1c-6bb8-5303-9e44-c813bb95c8ff', 's-bahn-bern:S2', '2017-11-24', '8508207', '8504194'),
  ('670d2fb8-f24f-5d96-a8ed-c3e6d09eb77a', 's-bahn-bern:RE5', '2018-03-03', '8507000', '8500207'), -- placeholder date, the day is not known
  ('fe1565db-9050-5b7f-890c-ed3bffcdba9f', 's-bahn-bern:RE5', '2018-03-03', '8500207', '8507000'), -- placeholder date, the day is not known
  ('2e714001-75c7-59f3-b6d9-0d0542c88530', 'fernverkehr:IR66', '2018-03-17', '8507000', '8504221'),
  ('dd870d69-cb4c-5fbb-99cd-e36fd66ce9ae', 'fernverkehr:IC5', '2018-03-17', '8504221', '8501008'),
  ('e4082581-49bf-555a-a67f-9dffeeafcd8d', 'fernverkehr:IC5', '2018-03-17', '8501008', '8504221'),
  ('56273c7a-66fd-5126-a46e-8f7bb59d261c', 'fernverkehr:IR66', '2018-03-17', '8504221', '8507000'),
  ('877980ee-d9ef-5c5f-85c2-d8c999982a45', 'fernverkehr:IC1', '2018-04-14', '8507000', '8503000'), -- placeholder date, the day is not known
  ('833c0813-bc0c-57b7-b38d-4101b6fe6c76', 'fernverkehr:IC2', '2018-04-14', '8503000', '8505300'), -- placeholder date, the day is not known
  ('ac71bf16-c07f-5b86-9f17-19ffed8e6d36', 'fernverkehr:IC2', '2018-04-14', '8505300', '8503000'), -- placeholder date, the day is not known
  ('cf8991b6-85bd-5a0a-8dee-a823ab710e35', 'fernverkehr:IC1', '2018-04-14', '8503000', '8507000'), -- placeholder date, the day is not known
  ('e08748f2-e95e-55de-856e-46f392a394aa', 's-bahn-bern:S6', '2018-05-12', '8507000', '8507089'), -- placeholder date, neither the year nor the day is known
  ('13993a6c-a438-5201-a521-7b65d5081e6a', 's-bahn-bern:S6', '2018-05-12', '8507089', '8507000'), -- placeholder date, neither the year nor the day is known
  ('a21bfbd3-76b0-540f-bdc6-918871dfb38f', 'fernverkehr:IC61', '2018-05-15', '8507000', '8500010'), -- placeholder date, the day is not known
  ('1bcc2631-63c2-550a-a98c-61a466e28e9b', 's-bahn-basel:S6', '2018-05-15', '8500010', '8516764'), -- placeholder date, the day is not known
  ('73eb2f1f-f96b-5bef-acc7-38a2487bc93b', 's-bahn-basel:S6', '2018-05-15', '8516764', '8500010'), -- placeholder date, the day is not known
  ('82f1993d-5abb-522f-bed5-dfbe11af236c', 'fernverkehr:IC3', '2018-05-15', '8500010', '8503000'), -- placeholder date, the day is not known
  ('92745dba-01b9-52f8-9e06-d797eab2a1c3', 'fernverkehr:IR70', '2018-05-15', '8503000', '8505000'), -- placeholder date, the day is not known
  ('70ed4663-f770-56fc-b825-87d827dce5bb', 's-bahn-bern:RE7', '2018-05-15', '8505000', '8508208'), -- placeholder date, the day is not known
  ('66a5d510-dd33-529a-bbe0-69688ea452f4', 's-bahn-bern:RE7', '2018-05-15', '8508208', '8507000'), -- placeholder date, the day is not known
  ('da03477f-1309-54e4-9d30-4b2f861511c0', 'fernverkehr:IR65', '2018-06-01', '8507000', '8504300'),
  ('256ab333-446e-56e2-9078-58aa0dc94843', 'arc-jurassien:R13', '2018-06-01', '8504300', '8504205'),
  ('459821e4-c474-5d63-baf4-476427939e29', 'arc-jurassien:S37', '2018-06-16', '8504300', '8504470'), -- placeholder date, neither the year nor the day is known
  ('12e18755-3f0f-56cc-8148-d4b36ec984d6', 'arc-jurassien:S37', '2018-06-16', '8504470', '8504300'), -- placeholder date, neither the year nor the day is known
  ('9692ee4d-cd95-5024-a9e4-765a8d66da12', 's-bahn-bern:RE1', '2018-07-07', '8507000', '8501609'), -- placeholder date, the day is not known
  ('4154a388-0fe1-526e-90df-b4602c82d384', 'fernverkehr:IC1', '2018-07-14', '8507000', '8503000'), -- placeholder date, the day is not known
  ('ba0f471a-b034-557f-93ab-aadfc797b8e5', 'fernverkehr:IC2', '2018-07-14', '8503000', '8505300'), -- placeholder date, the day is not known
  ('c58f44db-7cbe-5c7c-9386-b409cf600bbb', 'fernverkehr:IC2', '2018-07-14', '8505300', '8503000'), -- placeholder date, the day is not known
  ('63dd8b73-36d7-515f-b99d-5d0ac851d7af', 'fernverkehr:IC1', '2018-07-14', '8503000', '8507000'), -- placeholder date, the day is not known
  ('ce923107-4d3e-5395-bd05-ec3f69029654', 's-bahn-bern:S7', '2018-08-11', '8507000', '8507063'), -- placeholder date, neither the year nor the day is known
  ('b70c4137-e548-5733-ab94-f62828aa7cf3', 's-bahn-bern:S7', '2018-08-11', '8507063', '8507000'), -- placeholder date, neither the year nor the day is known
  ('2221bae0-5be6-56de-b2a5-3d6a3370e82c', 'fernverkehr:IC8', '2018-08-26', '8507000', '8503000'),
  ('bb0b9b91-a053-59ec-87dc-72280a37aa0f', 'fernverkehr:IC8', '2018-08-26', '8503000', '8507000'),
  ('41555cdf-047c-59c4-a7ec-5f3437ff8e51', 's-bahn-bern:RE1', '2018-09-01', '8507000', '8507475'),
  ('009b465f-63e2-5be4-b107-90171fed98e9', 's-bahn-bern:RE1', '2018-09-02', '8507475', '8507000'),
  ('18f207ec-47ef-54ea-a816-1baac7b35df1', 'fernverkehr:IR15', '2018-09-08', '8507000', '8501008'),
  ('dfc37924-5e3b-58c0-bf7e-310d0058b1e0', 'fernverkehr:IR15', '2018-09-08', '8501008', '8507000'),
  ('54d99d90-26e1-5d3f-8c15-1310915bbbf5', 's-bahn-bern:RE1', '2018-09-18', '8507000', '8507475'),
  ('55f560c7-e4f0-5077-957d-189fef6cfc66', 's-bahn-bern:RE1', '2018-09-18', '8507475', '8507000'),
  ('38ca7087-f720-5b2f-8c8d-80ff77dd453e', 'fernverkehr:IC1', '2018-09-22', '8507000', '8506302'),
  ('69fbe304-ccb6-5722-a966-fb506b79ebc9', 'fernverkehr:IC1', '2018-09-22', '8506302', '8507000'),
  ('ad06b4c8-03c5-5e2e-84c3-eb249ecee567', 'fernverkehr:IC8', '2018-09-22', '8507000', '8507483'),
  ('76e70211-3009-513d-8c0e-2a547b0f4911', 'fernverkehr:IC8', '2018-09-29', '8507000', '8501605'),
  ('7fd18558-9e48-5c54-a856-44e72919265d', 'matterhorn-gotthard-bahn-bvz:R41', '2018-09-29', '8501605', '8501689'),
  ('0b1afae4-1356-54f8-95eb-428adaf92849', 'gornergratbahn:CC-R48', '2018-09-29', '8501690', '8501694'),
  ('d73114a2-306f-5b73-954e-dc8625129689', 'gornergratbahn:CC-R48', '2018-09-29', '8501694', '8501690'),
  ('884a163a-95e9-5bb2-a501-6e0054907c8e', 'matterhorn-gotthard-bahn-bvz:R41', '2018-09-29', '8501689', '8501605'),
  ('0aa77b9b-8f1d-5555-a02a-f80902311bdf', 'fernverkehr:IC8', '2018-09-29', '8501605', '8507000'),
  ('9276c050-e419-5618-9ba0-500fd021f3c4', 'fernverkehr:IC1', '2018-10-06', '8507000', '8503000'),
  ('97a3ed74-7706-5ddb-862d-17c33accfa8d', 'fernverkehr:IR70', '2018-10-06', '8503000', '8505000'),
  ('66ee7a86-bed6-57a1-9279-a320ff084968', 'fernverkehr:IR85', '2018-10-06', '8505000', '8507492'),
  ('d505ed9a-230b-5f49-9715-b20ddd9f82a4', 'fernverkehr:IC61', '2018-10-06', '8507492', '8507000'),
  ('be5f9bd9-5971-5309-83f3-891925cb856c', 'fernverkehr:IC1', '2018-10-07', '8507000', '8501120'),
  ('9b7a5515-ccb5-55ad-99e0-660b7e1b0669', 'fernverkehr:IR90', '2018-10-07', '8501120', '8501609'),
  ('5997fd1b-971b-52be-a648-a067e8ec64b8', 'fernverkehr:IC8', '2018-10-07', '8501609', '8507000'),
  ('9ee9fcda-7f63-509f-bd2c-620219ee767e', 'fernverkehr:IC1', '2018-10-08', '8507000', '8503000'),
  ('ae68e808-31f1-546a-a1aa-bf3f7d0fbbad', 'fernverkehr:IC2', '2018-10-08', '8503000', '8505213'),
  ('b7d2c373-55f4-59a8-add2-6ac40c8a82fb', 'tilo:S20', '2018-10-08', '8505213', '8505400'),
  ('51bb6d21-fcf1-5997-8f62-1a2ea31f13cc', 'tilo:S20', '2018-10-08', '8505400', '8505213'),
  ('39ba690f-5b22-566f-9228-561ae6a8a032', 'fernverkehr:IC2', '2018-10-08', '8505213', '8503000'),
  ('908dc6a4-7e59-5241-b63b-8dcd8a4a7086', 'fernverkehr:IC1', '2018-10-08', '8503000', '8507000'),
  ('ea41d8e1-536d-580c-a930-7bc14ad3c2e6', 's-bahn-bern:S8', '2018-10-13', '8507000', '8508059'), -- placeholder date, the day is not known
  ('98d1f417-6b04-5f17-a7ee-d29b8411cea6', 's-bahn-bern:S8', '2018-10-13', '8508059', '8507000'), -- placeholder date, the day is not known
  ('94b1ad7e-b2e1-5a17-b0c9-0f5bf6386fc9', 'fernverkehr:IC1', '2018-11-12', '8507000', '8503000'),
  ('57502c79-3d68-5dd9-8af5-ed372de8cd17', 's-bahn-zuerich:S5', '2018-11-12', '8503000', '8502224'),
  ('3a5ad341-77b3-5446-8d75-f488853aefc1', 's-bahn-aargau:S26', '2018-11-12', '8502215', '8502119'),
  ('69e263ce-d064-5fba-8e87-c8b2c81c1074', 'fernverkehr:IR35', '2018-11-12', '8502119', '8507000'),
  ('ffe9c422-9cac-529e-89ee-5d466d4b1f66', 's-bahn-bern:RE5', '2019-03-02', '8507000', '8500207'), -- placeholder date, the day is not known
  ('7e4f8fb2-1c78-5db0-a6c6-df9ef076d496', 's-bahn-bern:RE5', '2019-03-02', '8500207', '8507000'), -- placeholder date, the day is not known
  ('91f85d9b-071d-50aa-a4be-408744ced3a6', 's-bahn-bern:S6', '2019-05-11', '8507000', '8507089'), -- placeholder date, neither the year nor the day is known
  ('abdb6ff0-4f9d-5439-b3e7-e288528f6ade', 's-bahn-bern:S6', '2019-05-11', '8507089', '8507000'), -- placeholder date, neither the year nor the day is known
  ('aa5f304a-7e97-5c44-8eb1-6cffa102c939', 'arc-jurassien:S37', '2019-06-15', '8504300', '8504470'), -- placeholder date, neither the year nor the day is known
  ('58a14467-6d16-5e09-b3ce-2458365c58ea', 'arc-jurassien:S37', '2019-06-15', '8504470', '8504300'), -- placeholder date, neither the year nor the day is known
  ('e2ffca14-70bd-513f-9f47-f2dab470a9f5', 's-bahn-zuerich:S9', '2019-07-20', '8503000', '8518924'), -- placeholder date, neither the year nor the day is known
  ('8406e438-0ae1-57e2-bcd8-ffdb264b2349', 's-bahn-zuerich:S9', '2019-07-20', '8518924', '8503000'), -- placeholder date, neither the year nor the day is known
  ('5ff5459a-643f-58d7-90bc-4116e4119d5c', 's-bahn-aargau:S14', '2019-08-03', '8502113', '8502165'), -- placeholder date, the day is not known
  ('078e08fc-dc50-5485-a116-9ade40875075', 'fernverkehr:IC8', '2019-09-14', '8507000', '8501609'),
  ('0bcb2d60-ea84-516b-86c6-f0fed9f3d5ec', 'matterhorn-gotthard-bahn-fo:R43', '2019-09-14', '8515296', '8501672'),
  ('911fa852-aad5-5d8f-99bb-10ffd19e93ca', 'matterhorn-gotthard-bahn-fo:R43', '2019-09-15', '8501672', '8515296'),
  ('96f6a699-b328-5997-8ce2-904248893b7f', 'fernverkehr:IC8', '2019-09-15', '8501609', '8507000'),
  ('6a05bad8-d95a-55da-a797-48775037e7b9', 's-bahn-bern:S8', '2019-10-05', '8507000', '8508059'), -- placeholder date, the day is not known
  ('4b789715-c884-5efc-ac91-584ec7b52fd7', 's-bahn-bern:S8', '2019-10-05', '8508059', '8507000'), -- placeholder date, the day is not known
  ('79cad6cc-da32-562c-90cb-f4b888a5b01b', 'fernverkehr:IR15', '2019-10-07', '8507000', '8501026'),
  ('d85ed69f-800d-50fc-8f5e-4151e3f5d388', 'fernverkehr:IR15', '2019-10-11', '8501026', '8507000'),
  ('414d065a-13c9-534b-b6b1-2cfc3f4b70f9', 's-bahn-bern:S5', '2020-01-25', '8507000', '8504128'),
  ('1050f35c-144f-5a7e-a2a1-17d146ff7584', 's-bahn-bern:S5', '2020-01-25', '8504128', '8507000'),
  ('ce9d7309-135b-562a-988d-e640efe582a7', 's-bahn-bern:S3', '2020-02-01', '8504410', '8504300'),
  ('36786435-09e4-5016-8937-930ad673a27e', 'verkehrsbetriebe-biel:FUN-22', '2020-02-01', '8504353', '8504355'),
  ('758535ca-ba0b-5ab6-a982-048e5cab157d', 's-bahn-bern:RE5', '2020-03-07', '8507000', '8500207'), -- placeholder date, the day is not known
  ('595a9e8b-3cc2-5f06-8a7a-4873bc99c103', 's-bahn-bern:RE5', '2020-03-07', '8500207', '8507000'), -- placeholder date, the day is not known
  ('e1a17e6a-d073-5f6e-b52c-8331b99150e9', 's-bahn-bern:RE1', '2020-07-04', '8507000', '8501609'), -- placeholder date, the day is not known
  ('01f692ca-5a01-568a-96b0-fbe141c50425', 'fernverkehr:IC3', '2020-07-06', '8509002', '8503000'),
  ('b68a7611-f296-5388-84e7-9c32ad4de31d', 'fernverkehr:IC1', '2020-07-06', '8503000', '8507000'),
  ('380c0d14-9715-57ed-8526-32ca402a54fc', 's-bahn-bern:S9', '2020-07-06', '8507000', '8508055'),
  ('451f2e3a-802d-51ea-aced-f6a0d7c35e1e', 's-bahn-bern:S7', '2020-08-15', '8507000', '8507063'), -- placeholder date, neither the year nor the day is known
  ('100ff2b8-6823-5de7-ba54-df2c3c24e86a', 's-bahn-bern:S7', '2020-08-15', '8507063', '8507000'), -- placeholder date, neither the year nor the day is known
  ('4d9e2d87-134d-59a5-93d0-c4cbe47cfb4e', 's-bahn-bern:S6', '2020-09-12', '8507000', '8507089'), -- placeholder date, neither the year nor the day is known
  ('6886c780-687a-5e73-95f5-468e52c797af', 's-bahn-bern:S6', '2020-09-12', '8507089', '8507000'), -- placeholder date, neither the year nor the day is known
  ('d784d246-98a2-5232-825e-914de5a714aa', 's-bahn-bern:S8', '2020-10-03', '8507000', '8508059'), -- placeholder date, the day is not known
  ('ae1532e9-b29f-55ab-875b-acdf316f97f5', 's-bahn-bern:S8', '2020-10-03', '8508059', '8507000'), -- placeholder date, the day is not known
  ('dfbeb0c7-8553-5070-bc45-8736a474ac20', 'fernverkehr:IC1', '2020-10-07', '8507000', '8503000'),
  ('44575c47-0968-5eae-8972-730890baab83', 'fernverkehr:IC1', '2020-10-07', '8503000', '8507000'),
  ('c4192127-872c-5aa5-b6c8-fde55b3fff31', 's-bahn-bern:S44', '2021-02-23', '8507000', '8508272'),
  ('d101526c-fbb4-5754-bb5e-db89ef8b1ab2', 's-bahn-bern:S44', '2021-02-24', '8508272', '8507000'),
  ('03eddbac-e37f-5ea2-8728-c1cdf2d1d01a', 's-bahn-bern:RE5', '2021-03-06', '8507000', '8500207'), -- placeholder date, the day is not known
  ('5591bcff-a75f-5e4a-ba61-d956e7b038f6', 's-bahn-bern:RE5', '2021-03-06', '8500207', '8507000'), -- placeholder date, the day is not known
  ('d6972b35-54d9-5212-a7a8-9b29b853dc52', 's-bahn-zuerich:S12', '2021-07-17', '8503000', '8506039'), -- placeholder date, neither the year nor the day is known
  ('ae6eedbd-0f58-5a64-8a47-3ee944cb01ab', 's-bahn-zuerich:S12', '2021-07-17', '8506039', '8503000'), -- placeholder date, neither the year nor the day is known
  ('c594b955-bb60-5926-97e9-12e47076aac0', 'fernverkehr:ICE:8500090-8507492', '2021-07-21', '8507000', '8011160'),
  ('45ee2550-58c0-50f1-ad9a-05b336cd95c2', 'fernverkehr:ICE:8500090-8507492', '2021-07-25', '8011160', '8507000'),
  ('98d42ab5-7dc4-5afe-b3f5-93174e2cee2e', 's-bahn-aargau:S14', '2021-08-07', '8502113', '8502165'), -- placeholder date, the day is not known
  ('50272c9f-91b0-53c2-a799-d2d70304febf', 's-bahn-bern:S8', '2021-10-02', '8507000', '8508059'), -- placeholder date, the day is not known
  ('8b97e66c-9713-5aa0-baf4-fb79d10b0d52', 's-bahn-bern:S8', '2021-10-02', '8508059', '8507000'), -- placeholder date, the day is not known
  ('a514e58c-3727-5c86-b2ce-e86bca5252a8', 'fernverkehr:IC1', '2022-02-06', '8507000', '8506000'),
  ('0fdbd2db-11ef-592e-94ae-77cd28f7647e', 'fernverkehr:IC1', '2022-02-06', '8506000', '8507000'),
  ('c0b6336e-c4d5-5d87-ba73-829f9a2b2cb4', 's-bahn-bern:RE5', '2022-03-05', '8507000', '8500207'), -- placeholder date, the day is not known
  ('f94719f4-2076-5dcd-bba8-2098f95d5030', 's-bahn-bern:RE5', '2022-03-05', '8500207', '8507000'), -- placeholder date, the day is not known
  ('1c0fafc8-f5f9-585a-9bac-10e1d080fce5', 'fernverkehr:IC1', '2022-05-08', '8507000', '8503000'),
  ('1771cdcf-806a-5e30-9ea0-f1cbc7685943', 'fernverkehr:IC3', '2022-05-08', '8503000', '8509002'),
  ('1990c6e7-349e-540b-ad98-8214e3a4c171', 'fernverkehr:IR13', '2022-05-08', '8509002', '8509404'),
  ('ecd337da-1cec-5b65-8b54-8417df1026b7', 's-bahn-st-gallen:S4', '2022-05-08', '8509404', '8509411'),
  ('2cdc8e78-8b69-5772-94aa-cf0fba1962b0', 's-bahn-st-gallen:S17', '2022-05-08', '8509411', '8503225'),
  ('10f645a4-26f4-59b0-a510-ca885a9ab09b', 's-bahn-zuerich:S2', '2022-05-08', '8503225', '8503000'),
  ('ffaa9811-7ce3-5c3f-a56c-332fe4a3ced7', 'fernverkehr:IC1', '2022-05-08', '8503000', '8507000'),
  ('4ee795c6-7f64-53c8-baab-4c299b3b7d2f', 'fernverkehr:IC61', '2022-05-17', '8507000', '8500010'),
  ('1ff3f1da-16b4-5c2a-ad02-0fcdbcfda650', 'fernverkehr:IC61', '2022-05-22', '8500010', '8507000'),
  ('0f6bc063-79d1-58ca-a2bc-8fac55a415e4', 'fernverkehr:IR15', '2022-06-11', '8507000', '8505000'),
  ('d678adb8-aac5-5fcf-b5d3-2af411fd4001', 'fernverkehr:IR42', '2022-06-11', '8505000', '8508391'),
  ('39840780-a891-5d5c-839f-b52aabdcd076', 'fernverkehr:IR70', '2022-06-12', '8505000', '8503000'),
  ('abc94a38-841d-506a-a4ef-effffd25b8ce', 'fernverkehr:IC1', '2022-06-12', '8503000', '8507000'),
  ('98a64f88-ef19-5d6d-9e27-c3491858949f', 'fernverkehr:IC1', '2022-06-22', '8507000', '8506302'),
  ('5cd41e67-0869-53ca-bef3-754e271fd7ce', 'fernverkehr:IC5', '2022-06-22', '8506302', '8501008'),
  ('69323006-9269-5c3d-8139-0b817a31adb2', 'fernverkehr:IR15', '2022-06-22', '8501008', '8507000'),
  ('c62280b8-a756-5760-b29a-98038acb10b7', 'fernverkehr:IC8', '2022-06-28', '8507000', '8501609'),
  ('df374e5b-cedc-5868-9d17-7587e6ea05e2', 'fernverkehr:IC8', '2022-06-29', '8501609', '8507000'),
  ('5aa99447-9064-5c7e-9c19-7502151358ef', 's-bahn-bern:RE1', '2022-07-02', '8507000', '8501609'), -- placeholder date, the day is not known
  ('7e630936-ca5d-57aa-a54f-bd9edb28c8f4', 'fernverkehr:IC1', '2022-08-19', '8507000', '8506000'),
  ('cf2f84f9-c3a2-594c-ac61-f957c88cf8ee', 'fernverkehr:IC1', '2022-08-19', '8506000', '8507000'),
  ('8fe2fb6d-f4d5-5eeb-b1e8-b6f048203976', 'fernverkehr:IC1', '2022-08-20', '8507000', '8506000'),
  ('47d2d029-1bac-59f7-bfd7-ee935bb34c63', 'fernverkehr:IC1', '2022-08-20', '8506000', '8507000'),
  ('e75649a3-7f72-5d90-b60e-999e1ee1f362', 's-bahn-bern:S8', '2022-10-01', '8507000', '8508059'), -- placeholder date, the day is not known
  ('b7e6a435-ed0a-5099-a27c-15e41220aaa7', 's-bahn-bern:S8', '2022-10-01', '8508059', '8507000'), -- placeholder date, the day is not known
  ('0c434155-c22c-5156-aea2-a90226990349', 's-bahn-zuerich:S7', '2022-10-06', '8503000', '8503110'),
  ('043c1421-e554-531d-8e66-c3c3c67fc6cd', 's-bahn-zuerich:S15', '2022-10-06', '8503110', '8503000'),
  ('3e40dc6e-8119-5a27-93a1-17cbf839b3c1', 'fernverkehr:IC1', '2022-10-27', '8507000', '8503016'),
  ('894d408d-869c-55ca-a1a3-a539b33dcb8a', 'fernverkehr:IC1', '2022-10-31', '8503016', '8507000'),
  ('146a7cfe-f249-5603-81b7-80a4d8d4d8ed', 'fernverkehr:IC81', '2022-11-02', '8507000', '8503000'),
  ('a3e18286-02e0-50e7-8f86-5ffbf403ca25', 'fernverkehr:IC81', '2022-11-02', '8503000', '8507000'),
  ('58ab5fa8-ec05-5156-91a3-b3f8f29b0ade', 'fernverkehr:IC8', '2022-11-03', '8507000', '8506000'),
  ('6a816d2b-ecb3-5cad-a084-791bbc8f0eaa', 'fernverkehr:IC8', '2022-11-04', '8506000', '8507000'),
  ('f8d9cbfb-b10e-5db9-a08b-f06f1501d95c', 'fernverkehr:IR15', '2022-12-03', '8501026', '8507000'),
  ('c9b28777-15b3-5ef8-ad62-5acd8bd56718', 'fernverkehr:EC:8500010-8501609', '2022-12-26', '8507000', '8500010'),
  ('8c29a273-fdaa-54d7-ace7-29ba13a405b9', 'fernverkehr:IC61', '2022-12-26', '8500010', '8507000'),
  ('3da2508e-641a-5945-96fe-6c255d1b9f24', 'fernverkehr:IC61', '2022-12-27', '8507000', '8500010'),
  ('43a869de-11eb-5ea3-9196-1b0e998e7cc6', 'fernverkehr:IC61', '2023-01-01', '8500010', '8507000'),
  ('c191cc1c-eb2f-58ae-a80d-36c1e3e13ad5', 'fernverkehr:IC8', '2023-01-03', '8507000', '8501605'),
  ('47b946a2-921d-5d5b-aff0-f6f61a6e55ae', 'fernverkehr:IR90', '2023-01-03', '8501605', '8501509'),
  ('05ab6501-109b-524e-bc84-7c4ea6d20492', 'fernverkehr:IR90', '2023-01-07', '8501509', '8501605'),
  ('0ffb4495-49d0-5b53-9703-990559c9ad96', 'fernverkehr:IC8', '2023-01-07', '8501605', '8507000'),
  ('6eb59289-57b8-5de1-a344-5e6b8fd031f6', 'fernverkehr:IR70', '2023-01-20', '8502204', '8503000'),
  ('cfad9130-333b-55c3-a529-755e1a62ba3c', 's-bahn-bern:RE1', '2023-01-20', '8507000', '8507478'),
  ('7a45a20e-5717-5c40-9f43-3e4150ce4c11', 'fernverkehr:IR15', '2023-02-01', '8507000', '8505000'),
  ('43bc6d83-da89-5996-bdf3-afe10fdab382', 'fernverkehr:IC21', '2023-02-01', '8505000', '8505300'),
  ('f66dad97-5366-52a6-80e2-5543c142a338', 'fernverkehr:IC21', '2023-02-01', '8505300', '8505000'),
  ('39690389-8980-59fc-b532-4829f3b0111e', 'fernverkehr:IR15', '2023-02-01', '8505000', '8507000'),
  ('01e24d8f-fea7-56c1-8337-746cea5cb131', 's-bahn-bern:RE5', '2023-03-04', '8507000', '8500207'), -- placeholder date, the day is not known
  ('3831a725-2575-539f-aa74-176bbdac645c', 's-bahn-bern:RE5', '2023-03-04', '8500207', '8507000'), -- placeholder date, the day is not known
  ('596c97d7-fb18-5552-9495-bbd536e0b8df', 'fernverkehr:IC61', '2023-04-03', '8507000', '8500010'),
  ('8a3338a6-1945-5b0e-ac0d-2d93cad1baae', 'fernverkehr:TGV:8500010-8503000', '2023-04-03', '8500010', '8768600'),
  ('daf69743-37db-5006-ba05-29b15528ded4', 'fernverkehr:IC61', '2023-04-08', '8500010', '8507000'),
  ('8aee878e-964e-5b14-a908-12a39b97b866', 'fernverkehr:TGV:8500010-8503000', '2023-04-08', '8768600', '8500010'),
  ('fc9b9221-5395-5f19-afe9-50669bed9da7', 'fernverkehr:IC61', '2023-05-15', '8507000', '8500010'),
  ('e2be4065-f9f3-51c9-854e-cad6d10ed562', 'fernverkehr:IC61', '2023-05-22', '8500010', '8507000'),
  ('27787dc0-3ac1-59be-b92c-c3b3aba3ea8f', 's-bahn-zuerich:S5', '2023-06-17', '8503000', '8502204'), -- placeholder date, the day is not known
  ('ca5e3b14-fcd5-5c57-a913-009211fca4f9', 's-bahn-aargau:S14', '2023-08-05', '8502113', '8502165'), -- placeholder date, the day is not known
  ('70148282-0bba-5af4-ac99-824f453a54c6', 's-bahn-bern:S8', '2023-10-07', '8507000', '8508059'), -- placeholder date, the day is not known
  ('a3d737a7-32ac-5f5f-beac-61826d3f487d', 's-bahn-bern:S8', '2023-10-07', '8508059', '8507000'), -- placeholder date, the day is not known
  ('1abcd398-7a4d-54e1-8824-918d3f090a95', 'fernverkehr:IC1', '2023-11-02', '8507000', '8506000'),
  ('afabd9fb-76e5-5bbe-bd66-ee8acb80891c', 'fernverkehr:IC1', '2023-11-03', '8506000', '8507000'),
  ('5f8ad0e5-a86c-5b4c-b455-80a17b0096b3', 'fernverkehr:IC1', '2023-12-13', '8507000', '8503000'),
  ('012cf422-b13f-51b1-8225-f0088f18ce2c', 'fernverkehr:IC3', '2023-12-13', '8503000', '8509000'),
  ('988f42b6-b367-5eb6-986a-b54688b9f5f9', 'rhaetische-bahn:S1', '2023-12-13', '8509000', '8509189'),
  ('1e7fdc70-fa4d-53ad-8806-52df3f6d2299', 'rhaetische-bahn:RE3', '2023-12-15', '8509253', '8509002'),
  ('78aab40a-23f6-5005-a972-7b8cc62d6c98', 'fernverkehr:IC3', '2023-12-15', '8509002', '8503000'),
  ('95ed934d-5629-5cbd-ab37-eef09f0500c0', 'fernverkehr:IC1', '2023-12-15', '8503000', '8507000'),
  ('ef774a73-7e4f-5e20-993c-ee397b36fe75', 'fernverkehr:IC8', '2024-01-01', '8507000', '8501605'),
  ('aa9098c1-d7da-5907-8e98-34e51399ef61', 'fernverkehr:IR90', '2024-01-01', '8501605', '8501509'),
  ('8097214e-e6c2-5018-a227-41fb29cb2dbf', 'fernverkehr:IR90', '2024-01-05', '8501509', '8501605'),
  ('5c841b35-42a0-5977-bf59-9c378c8f50d1', 'fernverkehr:IC8', '2024-01-05', '8501605', '8507000'),
  ('d64b2d27-655d-50f5-8a7f-adcc0b355f14', 's-bahn-bern:RE5', '2024-03-02', '8507000', '8500207'), -- placeholder date, the day is not known
  ('9f4869b9-42e7-5313-852d-1d3cd4f8e451', 's-bahn-bern:RE5', '2024-03-02', '8500207', '8507000'), -- placeholder date, the day is not known
  ('d0cd7ccf-dc0b-51d6-8c44-ce950cf19e9d', 'fernverkehr:IC1', '2024-03-13', '8507000', '8503016'),
  ('a07c8d07-7f7b-538c-a8ab-fa5e291595dc', 'fernverkehr:IC1', '2024-03-17', '8503016', '8507000'),
  ('3575ecf6-6679-57f0-b6b9-6919b80dd620', 's-bahn-zuerich:S5', '2024-06-15', '8503000', '8502204'), -- placeholder date, the day is not known
  ('1c51baa2-dc53-5a95-ba65-81c4dbae534d', 's-bahn-bern:RE1', '2024-07-06', '8507000', '8501609'), -- placeholder date, the day is not known
  ('81af4d5f-8a0f-5064-92cc-58adb2b4387f', 'fernverkehr:IC1', '2024-07-12', '8507000', '8503016'),
  ('13861ca1-e973-575f-9ac4-8a9a1763316c', 'fernverkehr:IC1', '2024-07-19', '8503016', '8507000'),
  ('f679282c-ea7d-51ac-9308-4cffeeb9f6cf', 's-bahn-bern:S8', '2024-10-05', '8507000', '8508059'), -- placeholder date, the day is not known
  ('6f7e026d-796f-57d0-b4d0-fda75377e355', 's-bahn-bern:S8', '2024-10-05', '8508059', '8507000'), -- placeholder date, the day is not known
  ('5b9f074e-c379-56f9-81f3-e367dd49717c', 'fernverkehr:IC8', '2024-10-19', '8507000', '8501609'),
  ('4b8e4454-eb07-53ab-a00d-1c439c9775bd', 'fernverkehr:IC8', '2024-10-20', '8501609', '8507000'),
  ('75ceb0ef-03db-55ad-b4a1-92483f797fbc', 'fernverkehr:PE-GPX', '2025-01-25', '8507271', '8501394'),
  ('9f2ec79d-cbb5-5104-be3a-f2b06e9d7659', 'fernverkehr:PE-30', '2025-01-25', '8501394', '8507271'),
  ('193af3ab-ce1d-5c09-aa73-eb1cbca13b39', 'fernverkehr:EC:8500010-8501609', '2025-01-31', '8507000', '8301700'),
  ('847c0e51-e146-5828-badb-65a0a0aab6cf', 'fernverkehr:EC:8500010-8501609', '2025-02-02', '8301700', '8507000'),
  ('7715d5c8-fa41-5be5-910f-9c2a9b6038e1', 'fernverkehr:IC1', '2025-02-15', '8507000', '8506210'),
  ('656b37eb-b76e-556d-8e15-c6c10e852116', 's-bahn-st-gallen:S23', '2025-02-15', '8506210', '8506290'),
  ('4b7bc1cd-e487-5ab4-987a-d23e5576871f', 's-bahn-st-gallen:S23', '2025-02-16', '8506290', '8506210'),
  ('877362bb-a61d-5052-aaac-f5d88ae12434', 'fernverkehr:IC1', '2025-02-16', '8506210', '8507000'),
  ('ef0a79b0-c05f-5a2c-a79c-a62d2df5354e', 's-bahn-bern:RE5', '2025-03-01', '8507000', '8500207'), -- placeholder date, the day is not known
  ('a0bc298d-333d-57bf-9d38-b7bc9ea19093', 's-bahn-bern:RE5', '2025-03-01', '8500207', '8507000'), -- placeholder date, the day is not known
  ('7a0449f9-0b8f-5478-963b-61a8be62fa8f', 'fernverkehr:IC1', '2025-07-11', '8507000', '8503016'),
  ('288e90fb-fc47-5f28-9308-809ae5d95728', 'fernverkehr:IC1', '2025-07-18', '8503016', '8507000'),
  ('e9ba1e7c-14e3-5145-8176-2838cb3fa98c', 's-bahn-aargau:S14', '2025-08-02', '8502113', '8502165'), -- placeholder date, the day is not known
  ('691e320c-97e5-5d62-acce-74085bf77ffa', 'fernverkehr:IC1', '2025-09-08', '8507000', '8503016'),
  ('3e3d4663-71cd-59ba-ba4e-79e93962ab09', 'fernverkehr:IC1', '2025-09-13', '8507000', '8503016'),
  ('c9a18320-55c0-574c-a311-2ba3ba281118', 'fernverkehr:IC8', '2025-09-18', '8503016', '8507000'),
  ('d2305e14-3047-5251-a157-5bde48b0389c', 'fernverkehr:IC1', '2025-09-19', '8503016', '8507000'),
  ('75ca788d-c6d4-5594-9149-ebca5e8e290c', 'fernverkehr:IC1', '2025-09-28', '8507000', '8503016'),
  ('5eab8984-2a38-5fff-9c54-7a107bb67caa', 's-bahn-bern:S8', '2025-10-04', '8507000', '8508059'), -- placeholder date, the day is not known
  ('2e8836fa-7959-52b3-a97f-14d50cb2a57e', 's-bahn-bern:S8', '2025-10-04', '8508059', '8507000'), -- placeholder date, the day is not known
  ('ab678145-475b-5b03-82ed-53e62da5423f', 'fernverkehr:IC8', '2025-10-10', '8503016', '8507000'),
  ('3dceed6a-11c2-5110-a020-4be0b195fe2f', 'fernverkehr:IC1', '2025-11-09', '8507000', '8506000'),
  ('badc2c97-ccee-536d-85dd-831adb2c1c74', 's-bahn-zuerich:S41', '2025-11-09', '8506000', '8503400'),
  ('94909983-d91f-5418-8cbf-d70edf13ed4d', 's-bahn-zuerich:RE48', '2025-11-09', '8503400', '8503006'),
  ('29159e06-07eb-53f9-a699-8e6a0555ec70', 's-bahn-zuerich:S9', '2025-11-09', '8503006', '8503310'),
  ('239dbbe7-2877-558d-84c2-ece3b132f4cc', 'fernverkehr:IC1', '2025-11-09', '8506000', '8507000'),
  ('221a0f68-2ef2-525a-8aef-62a93ef2501d', 'fernverkehr:IC1', '2025-11-29', '8507000', '8506000'),
  ('d58bd4c6-32f2-5b90-a16e-c1ef2ebc0dd7', 'fernverkehr:IC1', '2025-11-30', '8506000', '8507000'),
  ('d48cfea1-0517-55c3-b220-064f97e4878f', 'fernverkehr:IC1', '2025-12-12', '8507000', '8506000'),
  ('890f714f-b459-5c3e-be5e-e7677bf01240', 's-bahn-zuerich:S29', '2025-12-14', '8506000', '8506139'),
  ('3d154666-b4b0-52da-b51a-bb7cb8b2bb19', 's-bahn-zuerich:S29', '2025-12-14', '8506139', '8506000'),
  ('bcbc8a62-c0a1-5307-9267-5f3fe399ea73', 'fernverkehr:IC1', '2025-12-14', '8506000', '8507000'),
  ('96ef5846-3996-5d97-a65e-8707744d9ce6', 'fernverkehr:PE-GPX', '2026-01-24', '8507271', '8501394'),
  ('b43dc392-7164-5f71-8560-15ce417756f6', 'fernverkehr:PE-30', '2026-01-24', '8501394', '8507271'),
  ('1d225f02-ca6a-5a30-aba1-b54393a1fe13', 's-bahn-bern:RE5', '2026-03-07', '8507000', '8500207'), -- placeholder date, the day is not known
  ('049b6e66-e996-5649-a565-7eecdd31731d', 's-bahn-bern:RE5', '2026-03-07', '8500207', '8507000'), -- placeholder date, the day is not known
  ('e020439e-2929-5fd5-8d0c-b2af9a52256f', 'fernverkehr:IC1', '2026-04-03', '8507000', '8506000'),
  ('93334bec-8b1b-550d-a3bd-7896cf3d5a3d', 's-bahn-zuerich:S13', '2026-04-04', '8503283', '8503206'),
  ('7e9028de-e9b1-5bb3-bbcc-2a762a1fe774', 's-bahn-zuerich:S2', '2026-04-04', '8503206', '8503000'),
  ('691e96b3-6dea-50c8-b484-46c5f00204cc', 'fernverkehr:IC1', '2026-04-04', '8503000', '8507000'),
  ('4362537a-86f8-59f2-ab9f-20de9385ad43', 's-bahn-luzern:S1', '2026-06-18', '8502204', '8505000'),
  ('23042d4b-96da-57f3-9b25-79af33c5f4c3', 's-bahn-luzern:RE24', '2026-06-18', '8505000', '8500218'),
  ('41c20d35-74a0-58bb-9f35-d315cb98ed36', 'fernverkehr:IC6', '2026-06-18', '8500218', '8507000'),
  ('f5077792-1bef-5ca1-a22e-40f023b94b14', 's-bahn-bern:S3', '2026-06-18', '8507078', '8504410'),
  ('8cb1abd7-b099-59f2-89d9-6d2640f202a4', 's-bahn-bern:S9', '2026-06-20', '8508055', '8507000'),
  ('fc398897-f00b-5c4c-97b0-4174e2762a1c', 'fernverkehr:IC1', '2026-06-20', '8507000', '8503000'),
  ('1fcf6b64-63d3-5ad8-9e19-00c5fc44bb90', 's-bahn-zuerich:S9', '2026-06-20', '8503000', '8503310'),
  ('89792f35-c729-50a7-bff9-c21daafa266c', 's-bahn-zuerich:S9', '2026-06-20', '8503310', '8503000'),
  ('8ab04923-a229-5e1a-9ccf-0e72ddd0427e', 'fernverkehr:IC1', '2026-06-20', '8503000', '8506000'),
  ('bcf7cde4-9022-51dc-bb1d-ef4f41fb409f', 's-bahn-zuerich:S5', '2026-06-21', '8503125', '8503000'),
  ('6195bf8a-0596-5026-9e07-5c4ab8118975', 'fernverkehr:IC1', '2026-06-21', '8503000', '8507000'),
  ('8981ac5a-3c7b-5cd6-9382-a3c0333708e9', 's-bahn-bern:S9', '2026-06-21', '8507000', '8508055'),
  ('9bd4b063-08a0-564e-8b58-a9cd8c581a2b', 's-bahn-bern:S9', '2026-06-24', '8508055', '8507000'),
  ('a0fce965-a182-57e1-8b86-0f28636ce72c', 'fernverkehr:IR15', '2026-06-24', '8507000', '8505000'),
  ('979a0d71-fa1f-5af8-98ae-6d9c7738269f', 'fernverkehr:IR15', '2026-06-26', '8505000', '8507000'),
  ('772def8c-a589-5a24-adf5-142b0b264b51', 's-bahn-bern:S9', '2026-06-26', '8507000', '8508055'),
  ('9a1a042a-9eb0-572f-98a7-2e45d03b7aaa', 'fernverkehr:IR75', '2026-06-30', '8505000', '8506000'),
  ('65b5c696-5afe-5578-9b6e-d935a22bea7e', 'fernverkehr:IR75', '2026-06-30', '8506000', '8505000'),
  ('8d960d2b-40b8-5bc9-b5aa-2535b34841b6', 'fernverkehr:IC21', '2026-07-03', '8505000', '8505300'),
  ('09b9f46e-0107-5b6d-ad67-e6b060e09dd2', 'fernverkehr:IC21', '2026-07-03', '8505300', '8505000'),
  ('96dac901-d303-5f92-a703-912895f4ca4b', 's-bahn-bern:RE1', '2026-07-04', '8507000', '8501609'), -- placeholder date, the day is not known
  ('4bd32b12-1f0b-5e6b-851f-853e5fee6661', 'fernverkehr:IR15', '2026-07-05', '8505000', '8507000'),
  ('079ab5c6-1b7d-58a6-9025-4ad860604901', 's-bahn-bern:S9', '2026-07-05', '8507000', '8508055'),
  ('65b510db-7f5e-5800-b479-503a81c76904', 's-bahn-bern:S9', '2026-07-05', '8508055', '8507000'),
  ('23dbbcd3-1540-510d-a20a-58584738cf0a', 'fernverkehr:IR15', '2026-07-05', '8507000', '8505000'),
  ('757268f5-9739-5701-b8e8-b19a180fa044', 'fernverkehr:IR15', '2026-07-07', '8505000', '8507000'),
  ('7ab51ed0-eb27-5e90-9851-e3c5f0fd1044', 's-bahn-bern:S9', '2026-07-07', '8507000', '8508055'),
  ('320ce45f-5dac-5bba-8283-0f98c075a3b9', 's-bahn-bern:S9', '2026-07-07', '8508055', '8507000'),
  ('d8e0b7cc-c101-5b37-8dee-6d5976a291b7', 'fernverkehr:IR15', '2026-07-07', '8507000', '8505000'),
  ('b27b725f-58bf-5808-b0fd-4eb9a4bc53ef', 'fernverkehr:IR26', '2026-07-11', '8505000', '8500218'),
  ('3c895324-0cc5-5523-b960-e848cb158547', 'fernverkehr:IR55', '2026-07-11', '8500218', '8500202'),
  ('6a782919-6e49-5459-a8f7-ef246619ff7a', 'fernverkehr:IR55', '2026-07-11', '8500202', '8500218'),
  ('f8d15986-a1d0-503a-b717-922d6eac6a32', 'fernverkehr:IR16', '2026-07-11', '8500218', '8503000'),
  ('ead05557-3006-5dc1-bd88-23cb5aa4930f', 'fernverkehr:IR70', '2026-07-11', '8503000', '8505000'),
  ('e89c5601-854a-5008-a203-e1642e7eccf6', 'fernverkehr:IR70', '2026-07-12', '8505000', '8503000'),
  ('155d5069-5f99-5154-9cd8-7ed000223833', 's-bahn-zuerich:S12', '2026-07-12', '8503000', '8506000'),
  ('1b696130-d810-500f-94ab-467aff8c37aa', 's-bahn-zuerich:S12', '2026-07-12', '8506000', '8503000'),
  ('5af5f81b-74ff-51c6-bdd8-1252942af6b8', 'fernverkehr:IR70', '2026-07-12', '8503000', '8505000'),
  ('f3616a5b-14fd-58c2-9fef-3c4b1d13a9ad', 'fernverkehr:IR70', '2026-07-15', '8502204', '8503000'),
  ('12a24564-a80f-56c7-a873-d3a081c56a97', 'fernverkehr:IR70', '2026-07-15', '8503000', '8505000'),
  ('a54a290d-5a48-5d72-9096-67f9945c51f3', 'fernverkehr:IR15', '2026-07-17', '8505000', '8507000'),
  ('123de94f-3f79-5246-8ec0-985706989c4d', 'fernverkehr:IR15', '2026-07-17', '8507000', '8505000'),
  ('70498130-bba5-5daa-af6f-5ba6a876ff1b', 'fernverkehr:IR15', '2026-07-18', '8505000', '8507000'),
  ('3a77ae8e-f3f2-5528-abc5-c1e87a5551ed', 's-bahn-bern:S9', '2026-07-18', '8507000', '8508055'),
  ('2311c003-4161-524a-be6d-6d57f9459085', 's-bahn-bern:S9', '2026-07-18', '8508055', '8507000'),
  ('9b2c28ba-2267-56bd-8e53-1b4c76dacba4', 'fernverkehr:IR15', '2026-07-18', '8507000', '8505000'),
  ('9da9daf5-b1bc-5ee7-b003-cfb8ba031cab', 'fernverkehr:IR70', '2026-07-25', '8505000', '8503000'),
  ('701cd083-67d9-5215-b222-c8985a32226d', 'fernverkehr:IR70', '2026-07-25', '8503000', '8505000'),
  ('02f5ffb9-c09e-5cf3-86cc-7541a9226684', 'fernverkehr:IR70', '2026-07-26', '8505000', '8502204'),
  ('2aca2750-2510-5c41-b5b7-a0d201b4c143', 'fernverkehr:IR70', '2026-07-26', '8502204', '8505000'),
  ('ef811192-3fff-50a5-aef6-2f33bb5887e9', 'fernverkehr:IR15', '2026-07-31', '8505000', '8507000'),
  ('dc5228c3-34d2-5314-aa97-abed03dfe72a', 'fernverkehr:IR15', '2026-07-31', '8507000', '8505000'),
  ('e895606c-ba3a-588e-ac32-56540752b675', 'fernverkehr:IR15', '2026-08-01', '8505000', '8507000'),
  ('c621d2bb-79e6-5178-a5ef-1e5c39254e75', 'fernverkehr:IR15', '2026-08-01', '8507000', '8505000'),
  ('82e1fb39-b33f-5331-bf8c-370391399264', 'fernverkehr:IR85', '2026-08-09', '8505000', '8507492'),
  ('f2d39eea-c9e5-5e90-a4dd-196b506787ec', 's-bahn-bern:S1', '2026-08-09', '8507005', '8507000'),
  ('644741e2-05db-5392-bad3-c747e0022fd5', 'fernverkehr:IR15', '2026-08-09', '8507000', '8505000'),
  ('40455d76-556f-50a8-89a7-c9e446882346', 'fernverkehr:IR15', '2026-08-12', '8505000', '8507000'),
  ('52dcdce9-24d3-5c35-98b9-53c5e25709d7', 'fernverkehr:IR15', '2026-08-12', '8507000', '8505000'),
  ('e2320d77-6bbb-5cf8-91b9-4b889b65bab8', 'fernverkehr:IR70', '2026-08-14', '8505000', '8503000'),
  ('17c53eaa-f745-5434-9048-03f48b940cbb', 'fernverkehr:IR55', '2026-08-14', '8503000', '8503016'),
  ('c057176e-136a-5b2e-bf23-731ab9c6c4cd', 'fernverkehr:IR75', '2026-08-14', '8503016', '8505000'),
  ('24685593-3a7c-514e-b07b-817217689655', 'fernverkehr:IR15', '2026-08-30', '8505000', '8507000'),
  ('6fc0c19c-e262-5d65-8d42-8f1e3ed1bce7', 's-bahn-bern:S9', '2026-08-30', '8507000', '8508055'),
  ('d961de30-ee0f-5f17-926d-8ad5b51442c0', 'fernverkehr:IR15', '2026-08-30', '8507000', '8505000'),
  ('0811a9f2-e984-54fb-8194-5b6089618154', 'fernverkehr:IR70', '2026-09-04', '8505000', '8503000'),
  ('5f922b32-2c2f-5864-a56b-c58de06d3848', 'fernverkehr:IC8', '2026-09-04', '8503000', '8501609'),
  ('7e73dded-72ae-5133-9bcf-d8da22f7eb1a', 'fernverkehr:IC8', '2026-09-06', '8501609', '8507000'),
  ('256a5704-c810-56e7-a754-6f058f049be3', 'fernverkehr:IR15', '2026-09-06', '8507000', '8505000'),
  ('7942cb15-8132-5b7b-8eed-ff073501f1ec', 'fernverkehr:IR15', '2026-09-10', '8505000', '8507000'),
  ('5f719830-2642-5bdc-82ae-18528424ade6', 's-bahn-bern:S9', '2026-09-10', '8507000', '8508055'),
  ('4a70fc55-9c8b-5db0-9ec6-438eee2da808', 's-bahn-bern:S9', '2026-09-13', '8508055', '8507000'),
  ('1c6bdf5f-a862-5d32-bc4c-e67a308ccbc6', 'fernverkehr:IR15', '2026-09-13', '8507000', '8505000'),
  ('7a6d6138-237f-5ae0-93db-e8bf41dcf351', 'fernverkehr:IC21', '2026-09-15', '8505000', '8500218'),
  ('e470c3f9-3ed0-572a-9a34-afe474a821cd', 'fernverkehr:IC5', '2026-09-15', '8500218', '8504300'),
  ('357e0275-3c7b-572f-8eba-c88fcf301d3a', 'fernverkehr:IR55', '2026-09-15', '8504300', '8500218'),
  ('5d100bfe-6108-5318-a063-176855fea57c', 's-bahn-luzern:RE24', '2026-09-15', '8500218', '8505000'),
  ('b8c4760a-519b-5232-aa5a-5874263b80cc', 'fernverkehr:IR70', '2026-09-16', '8505000', '8503000'),
  ('51350c18-5e6f-502a-8868-d1f48a93074d', 's-bahn-zuerich:S16', '2026-09-16', '8503000', '8503006'),
  ('d3b7ae49-31fb-55d9-b118-d7bfa1df646a', 's-bahn-zuerich:S16', '2026-09-16', '8503006', '8503000'),
  ('68d3e9e1-574b-5058-98fb-c854c0aaf9b9', 'fernverkehr:IR70', '2026-09-16', '8503000', '8505000'),
  ('71a06aa1-1291-5853-976d-f9b2467a6583', 'rigi-bahnen-ag:CC-R82', '2026-09-19', '8508464', '8505069'),
  ('e88c158f-c29e-5f26-aea8-c9deeaccf3c1', 'rigi-bahnen-ag:CC-R81', '2026-09-19', '8505069', '8505063'),
  ('97f1ff84-b4f9-5843-bd22-59239d108ac8', 'fernverkehr:IR32', '2026-09-19', '8505004', '8505000'),
  ('86486b6e-25d5-5c8d-9a90-6fafd8f631ca', 'fernverkehr:IR75', '2026-09-19', '8505000', '8503202'),
  ('b91f54a1-00e8-527b-998c-8997ff26008e', 's-bahn-zuerich:S2', '2026-09-19', '8503202', '8503206'),
  ('aac5ac87-8a7e-5fb9-abfd-7c1f4a59c729', 's-bahn-zuerich:S2', '2026-09-19', '8503206', '8503202'),
  ('0c293627-5df7-535e-8cc0-09ee1c7beced', 'fernverkehr:IR75', '2026-09-19', '8503202', '8505000'),
  ('691c1873-1892-5fee-a7ed-d1a33fa235eb', 'fernverkehr:IR15', '2026-09-20', '8505000', '8507000'),
  ('bac62e5b-ff64-5d14-9cd1-cf99c3abbb05', 'gurtenbahn:FUN-2351', '2026-09-20', '8507097', '8507099'),
  ('f7ebd1d5-d590-58dc-baae-97bd9e7bcc4d', 'gurtenbahn:FUN-2351', '2026-09-20', '8507099', '8507097'),
  ('243d9e59-c1ab-5b47-9721-bb02bb3cf507', 's-bahn-bern:S3', '2026-09-20', '8507078', '8507000'),
  ('6a084863-dd78-58ca-8e9a-fcb3a4b51d58', 's-bahn-bern:RE7', '2026-09-20', '8507000', '8505000'),
  ('3f3686de-6231-5fe8-9093-c933db1f912a', 'fernverkehr:IR70', '2026-09-26', '8505000', '8503000'),
  ('22a947a4-7bf1-53c0-8966-f7f1ce98f841', 'fernverkehr:IC5', '2026-09-26', '8503000', '8506302'),
  ('fa137676-38b2-51e8-ba6a-2cfbbaf3aee1', 'fernverkehr:IC5', '2026-09-26', '8506302', '8503000'),
  ('8d1705c8-5085-58d7-9b13-ee19b3229e87', 'fernverkehr:IR70', '2026-09-26', '8503000', '8505000'),
  ('c1d3a525-59b5-5e39-82d4-68619ed2b126', 'buergenstock-bahn-ag:FUN-2554', '2026-09-27', '8508489', '8508491'),
  ('29f58287-51f7-537e-8a46-c37553414ce3', 'fernverkehr:IR70', '2026-09-29', '8505000', '8502204'),
  ('24628fda-ae47-5a45-96ac-2935aa9d5f75', 'fernverkehr:IR70', '2026-09-29', '8502204', '8505000'),
  ('81f3548d-49be-5ba4-8cd0-06cdf4173bcd', 'fernverkehr:IR70', '2026-09-30', '8505000', '8503000'),
  ('75bdfd43-551b-5f22-af99-026a19eeb899', 'fernverkehr:IC8', '2026-09-30', '8503000', '8503016'),
  ('7f04f19c-7320-55ad-bfb0-ed15e0f86f82', 's-bahn-bern:S8', '2026-10-03', '8507000', '8508059'), -- placeholder date, the day is not known
  ('b0195376-6c4a-5e21-8123-c9523071484b', 's-bahn-bern:S8', '2026-10-03', '8508059', '8507000'), -- placeholder date, the day is not known
  ('9d1e410a-3e7c-54cc-8c9a-5396b3b2de80', 's-bahn-zuerich:S2', '2026-10-04', '8503016', '8503000'),
  ('d650d636-2a1f-571f-90a6-455954a1240d', 'fernverkehr:IR70', '2026-10-04', '8503000', '8505000'),
  ('0ccc968e-7da8-5dcc-b49b-6377f398940a', 'fernverkehr:IR70', '2026-10-05', '8505000', '8502204'),
  ('ab3f8bcf-4a8b-584c-b82b-f19af787e89d', 'fernverkehr:IR70', '2026-10-05', '8502204', '8505000'),
  ('bf49472b-dd69-56f7-9e8c-8ba56998eb9d', 'fernverkehr:IR70', '2026-10-06', '8505000', '8502204'),
  ('0c1b596e-1dae-5e0a-b997-f13f4ca32778', 'fernverkehr:IR70', '2026-10-06', '8502204', '8505000'),
  ('364cbe84-c816-5644-92c8-b3b0b9f01d69', 'fernverkehr:IR70', '2026-10-07', '8505000', '8502204'),
  ('7f0ed6b7-6e34-578d-9beb-ae5112ccd0ff', 'fernverkehr:IR70', '2026-10-07', '8502204', '8505000'),
  ('fb3d854f-973f-5836-ac70-cff4ea998d1b', 'fernverkehr:IR70', '2026-10-08', '8505000', '8502204'),
  ('5d2a5385-3461-5477-bc44-438693180ae5', 'fernverkehr:IR70', '2026-10-08', '8502204', '8505000'),
  ('db0f1d28-9f81-5945-b36b-e1c35c88ffb8', 'fernverkehr:IR15', '2026-10-10', '8505000', '8507000'),
  ('14b3ee1c-c750-5b51-b6d5-a1c5069c483a', 's-bahn-bern:S9', '2026-10-10', '8507000', '8508055'),
  ('05cbc251-42ad-5173-b88e-82a7b6567d53', 's-bahn-bern:S9', '2026-10-10', '8508055', '8507000'),
  ('079c0851-2e83-5710-b39d-6419ea1a47ea', 'fernverkehr:IC6', '2026-10-10', '8507000', '8500218'),
  ('c3b12030-1683-54fd-b5e5-fc4da4a4acc6', 's-bahn-luzern:RE24', '2026-10-10', '8500218', '8505000'),
  ('fe3a8880-b5b5-5cfc-84ff-308395d9498f', 'fernverkehr:IR15', '2026-10-11', '8505000', '8507000'),
  ('a37514cf-ed9f-5f45-aaa8-98d4e1659d39', 'fernverkehr:IC61', '2026-10-11', '8507000', '8500218'),
  ('74a69cb3-08a6-526e-b316-b01f105e7287', 's-bahn-luzern:RE24', '2026-10-11', '8500218', '8505000'),
  ('19476e17-0674-5c5f-804d-ac2bd6b566cb', 'fernverkehr:IR70', '2026-10-12', '8505000', '8502204'),
  ('5504cb8c-9289-50dd-9517-551fc6e4953d', 'fernverkehr:IR70', '2026-10-12', '8502204', '8505000'),
  ('23008ae3-5343-56d0-bade-875838ade1c0', 'fernverkehr:IR15', '2026-10-13', '8505000', '8507000'),
  ('4121df5f-d130-5936-829e-919d8abdf1a0', 's-bahn-bern:S3', '2026-10-13', '8507000', '8504410'),
  ('800caf1d-93e9-5e49-b41e-f93fc708a391', 's-bahn-bern:S8', '2026-10-13', '8504410', '8507000'),
  ('38adb045-7207-5311-958e-7af9b00511ac', 'fernverkehr:EC:8500010-8501609', '2026-10-13', '8507000', '8500218'),
  ('e288b90e-a1f7-5162-8a64-970fd4fd6419', 's-bahn-luzern:RE24', '2026-10-13', '8500218', '8505000'),
  ('be397b43-884f-5444-b482-023fe22138f3', 'fernverkehr:IR70', '2026-10-14', '8505000', '8502204'),
  ('561dc13a-31e2-51d8-b37b-12b25c47eedf', 'fernverkehr:IR70', '2026-10-14', '8502204', '8505000'),
  ('ed61bf78-be96-5c37-871b-33fd55a23c9e', 'fernverkehr:IR70', '2026-10-15', '8505000', '8502204'),
  ('7dbb71c6-063d-5ddc-b0d7-59dc8e4832cf', 'fernverkehr:IR70', '2026-10-15', '8502204', '8505000'),
  ('fedac514-4b68-5d2c-b863-d6857638a58e', 'fernverkehr:IR32', '2026-10-17', '8505000', '8505004'),
  ('4158bffd-ffcd-51a6-a181-8cafa72354a2', 'fernverkehr:IC21', '2026-10-17', '8505004', '8505000'),
  ('1f9bb7c6-bb66-5fd6-9c0f-78b8309f13d8', 'fernverkehr:IR70', '2026-10-19', '8505000', '8502204'),
  ('b4609532-6d59-546b-9c3c-3af2252a9ccc', 'fernverkehr:IR70', '2026-10-19', '8502204', '8505000'),
  ('6cef613e-3e12-523d-8b59-0f050613054b', 'fernverkehr:IR70', '2026-10-20', '8505000', '8502204'),
  ('1072822d-a457-5dd9-b03c-519ebfc10902', 'fernverkehr:IR70', '2026-10-20', '8502204', '8505000'),
  ('2a8ecd0a-6595-536e-b63b-53dd4aa856af', 'fernverkehr:IR70', '2026-10-21', '8505000', '8502204'),
  ('fde28360-71a8-51be-b6eb-a83cddc4ae9c', 'fernverkehr:IR70', '2026-10-21', '8502204', '8503000'),
  ('7d214b87-5a2e-5f6e-a8b1-603d64b22abe', 'fernverkehr:IR70', '2026-10-21', '8503000', '8505000'),
  ('4b58643c-33e8-549d-8d94-37b5b55b3f01', 'fernverkehr:IR70', '2026-10-22', '8505000', '8502204'),
  ('7655cd14-2278-5970-b552-012bbae6b28e', 'fernverkehr:IR70', '2026-10-22', '8502204', '8505000'),
  ('d0b47d28-5a0a-5b14-93e5-9abb4f879dee', 'fernverkehr:IR70', '2026-10-24', '8505000', '8503000'),
  ('0e9dcf02-2ae4-5cc9-9d31-8d963268b2b8', 's-bahn-zuerich:S15', '2026-10-24', '8503000', '8503125'),
  ('70bea67d-a2bc-5228-877d-bbbcc6b92a38', 's-bahn-zuerich:S15', '2026-10-24', '8503125', '8503000'),
  ('88c6b9d2-94cb-5404-a5b5-419d38b5bc0f', 'fernverkehr:IC1', '2026-10-24', '8503000', '8507000'),
  ('f966dbf8-3c76-5783-bb2b-1f440bfa3cdc', 's-bahn-bern:S9', '2026-10-24', '8507000', '8508055'),
  ('00c36174-5905-519b-b512-5a5ee1e882d8', 's-bahn-bern:S9', '2026-10-24', '8508055', '8507000'),
  ('acdd7399-fb7b-56fe-a09e-de59d9962d3f', 'fernverkehr:IR15', '2026-10-24', '8507000', '8505000'),
  ('587a85c2-1a00-5e3b-8cce-214f31ede929', 'fernverkehr:IR70', '2026-10-26', '8505000', '8502204'),
  ('9ffc886f-7110-5001-9401-672abb0befe6', 'fernverkehr:IR70', '2026-10-26', '8502204', '8505000'),
  ('29495246-a81d-56f7-af3c-b94970d70e34', 'fernverkehr:IR70', '2026-10-27', '8505000', '8502204'),
  ('892ad0ee-5c88-52fc-8be7-db3be8a848cc', 'fernverkehr:IR70', '2026-10-27', '8502204', '8503000'),
  ('99c79306-5e2c-5522-8277-375eb5b1512b', 'fernverkehr:IR70', '2026-10-27', '8503000', '8505000'),
  ('56bf4130-fa8c-53ba-92e9-8abf0541abbc', 'fernverkehr:IR70', '2026-10-28', '8505000', '8502204'),
  ('305ecf3b-4827-5739-b760-9d114148b93a', 'fernverkehr:IR70', '2026-10-28', '8502204', '8505000'),
  ('56f5bd45-a56d-5d57-96b1-5f61cce4878c', 'fernverkehr:IR70', '2026-10-29', '8505000', '8502204'),
  ('69d98d4e-69f8-58bf-bab0-df569d55dc88', 'fernverkehr:IR70', '2026-10-29', '8502204', '8505000'),
  ('5e7d1bc7-b0dd-55d3-affc-c870059d0dec', 'fernverkehr:IR15', '2026-11-01', '8505000', '8502001'),
  ('67fed89c-ebb3-54c0-be21-713c851ade10', 'fernverkehr:IR27', '2026-11-01', '8502001', '8505000'),
  ('7ed1dc8d-3bb5-5135-a041-1dd02655dde8', 'fernverkehr:IR75', '2026-11-07', '8505000', '8503000'),
  ('1734723e-acb9-5b65-8387-e1ec42c4fa32', 's-bahn-zuerich:S6', '2026-11-07', '8503008', '8503504'),
  ('63e2d0c2-bdc2-59eb-9107-954ccd6ebf4a', 's-bahn-zuerich:RE12', '2026-11-07', '8503504', '8500218'),
  ('a66dd92e-5c00-5e0a-88ab-2f164b2dc3ad', 'fernverkehr:IR27', '2026-11-07', '8500218', '8505000'),
  ('d0371fc0-acc0-550b-a2ff-5f3b63e00e01', 'fernverkehr:IR15', '2026-11-08', '8505000', '8504100'),
  ('ff9ea1f3-7c19-5bd1-8157-43d9718101ea', 'fernverkehr:IC1', '2026-11-08', '8504100', '8503000'),
  ('65fbbb8b-d348-5635-930f-2ec840293cbc', 's-bahn-zuerich:S6', '2026-11-08', '8503000', '8503008'),
  ('76d93484-e946-5a61-9323-5b90853523f0', 's-bahn-zuerich:S6', '2026-11-09', '8503008', '8503000'),
  ('d6870b77-b9f3-5359-bada-b438f86ea1a9', 'fernverkehr:IR70', '2026-11-09', '8503000', '8505000'),
  ('eb56e382-96a3-5831-9b5b-2299d8e305a8', 'fernverkehr:IR70', '2026-11-11', '8505000', '8502204'),
  ('7229725e-5374-52c8-bf6a-56a89aa70bb1', 'fernverkehr:IR70', '2026-11-11', '8502204', '8503000'),
  ('f557da80-a377-59b1-9fa7-316a281c9d70', 'fernverkehr:IR70', '2026-11-11', '8503000', '8505000'),
  ('c87d47d6-7fd6-530e-956a-d0a735f6c017', 'fernverkehr:IR75', '2026-11-14', '8505000', '8503202'),
  ('8a8643a9-6d98-5c96-8033-3b8d0adf2edd', 'fernverkehr:IR35', '2026-11-14', '8503202', '8503207'),
  ('3029539b-5612-519b-a225-0b9b64b20916', 's-bahn-zuerich:S8', '2026-11-14', '8503207', '8503202'),
  ('a9be572b-e6aa-502b-a29e-a45fc72a173b', 'fernverkehr:IR75', '2026-11-14', '8503202', '8505000'),
  ('244c46cb-79b3-5d95-8b83-235d45306bf2', 'fernverkehr:IR70', '2026-11-15', '8505000', '8503000'),
  ('5f19c9cd-3f57-57a0-9973-8b16ee00af85', 'fernverkehr:IC5', '2026-11-15', '8503000', '8502113'),
  ('a7c23b22-99eb-55f1-9862-b4b84c348407', 'fernverkehr:IC5', '2026-11-15', '8502113', '8500218'),
  ('21112344-d100-54c3-bfc9-b32b2be49034', 'fernverkehr:IR27', '2026-11-15', '8500218', '8505000'),
  ('9099c05d-2f6a-565c-be81-6e0f54bd99e2', 'fernverkehr:IR15', '2026-11-17', '8505000', '8507000'),
  ('526dfb61-e114-58e4-82a1-b29f59c7f7a4', 's-bahn-bern:S9', '2026-11-17', '8507000', '8508055'),
  ('a8f32bdf-25b7-51a4-85a4-f1cb983c9c66', 's-bahn-bern:S9', '2026-11-17', '8508055', '8507000'),
  ('42b5cc4c-b6fe-55ee-9f86-8905b1e1e69e', 'fernverkehr:IR15', '2026-11-17', '8507000', '8505000'),
  ('0dd56e4c-538d-5ca4-963d-eb0f2626be84', 'rigi-bahnen-ag:CC-R82', '2026-11-20', '8508464', '8505075'),
  ('96eda797-e069-56d4-b3dc-5d463d299c1a', 'rigi-bahnen-ag:CC-R82', '2026-11-20', '8505069', '8505074'),
  ('1849ec07-6b1c-50e3-91a0-3702843477e0', 'rigi-bahnen-ag:CC-R82', '2026-11-20', '8505074', '8508464'),
  ('2ccd0887-b3f9-5502-b25f-8f0f23616f9e', 's-bahn-luzern:S9', '2026-11-21', '8505000', '8502034'),
  ('9ffc3d16-a6b0-5e4c-bf31-1560f09164e7', 's-bahn-aargau:S14', '2026-11-21', '8502168', '8502165'),
  ('8e25d8ec-7edf-502e-8eee-7aa7a7d8f937', 's-bahn-aargau:S14', '2026-11-21', '8502165', '8502113'),
  ('697b9288-14ca-59d7-944a-c9997adf0281', 'fernverkehr:IC5', '2026-11-21', '8502113', '8500218'),
  ('a9f50c59-e86c-5251-a120-17fe2308e7ab', 'fernverkehr:IR27', '2026-11-21', '8500218', '8505000'),
  ('7aef3651-4083-5cd1-92f9-cdd9ea190695', 'fernverkehr:IR75', '2026-11-22', '8505000', '8503000'),
  ('3442e684-0e83-5a02-86f5-3d1cb93eddf6', 's-bahn-zuerich:S6', '2026-11-22', '8503008', '8503000'),
  ('04031e93-484a-5a11-8507-fd2f56035452', 'fernverkehr:IR75', '2026-11-22', '8503000', '8505000'),
  ('6345ada5-d6de-5f2c-b16c-088722fad18a', 'fernverkehr:IR70', '2026-11-24', '8505000', '8502204'),
  ('50c84744-a6b3-5863-a4bd-7bfb051a0090', 'fernverkehr:IR70', '2026-11-24', '8502204', '8505000'),
  ('4f84bf69-07b5-5258-90ec-23b862b8fdec', 'fernverkehr:IR70', '2026-11-25', '8505000', '8502204'),
  ('f25d9ec4-fcba-52de-be3e-ed7d9c420c01', 'fernverkehr:IR70', '2026-11-25', '8502204', '8505000'),
  ('265d620c-43f6-5a5a-92fe-cfcc81694d3a', 'fernverkehr:IR75', '2026-11-28', '8505000', '8503000'),
  ('1564d9c8-5ae8-5451-a1f9-57d2ebef6e1f', 's-bahn-zuerich:S6', '2026-11-28', '8503000', '8503008'),
  ('f078e0cd-233b-5dcd-85c7-9fc2fcc458db', 's-bahn-zuerich:S6', '2026-11-29', '8503008', '8503000'),
  ('494082a3-d1c2-502f-9669-d159847cb2bf', 'fernverkehr:IR70', '2026-11-29', '8503000', '8505000'),
  ('7115ad46-6dfc-5aea-b538-6d398fb9656f', 'fernverkehr:IR70', '2026-12-01', '8505000', '8502204'),
  ('9a878989-efde-56c3-baef-473ea723423b', 'fernverkehr:IR70', '2026-12-01', '8502204', '8505000'),
  ('2bbe4eaf-95c0-5886-b2f1-bb46a181ad34', 'fernverkehr:IC21', '2026-12-05', '8505000', '8505300'),
  ('33ab1312-afdf-5afb-a81a-475d8e3e76d1', 'tilo:RE80', '2026-12-05', '8505300', '8505400'),
  ('4739c998-39e6-5533-83a5-e50177e829ef', 'tilo:S20', '2026-12-05', '8505400', '8505213'),
  ('7da7fc65-c9a1-547a-ae1c-84198acfde58', 'fernverkehr:EC:8503000-8505307', '2026-12-05', '8505213', '8505004'),
  ('15db4694-6e79-5a95-84eb-fe1030f24242', 'fernverkehr:IR26', '2026-12-05', '8505004', '8505000'),
  ('213481ec-37aa-5130-ad12-21ff3f3662b2', 'fernverkehr:IR70', '2026-12-09', '8505000', '8502204'),
  ('4ea045a8-5537-5ef6-91d8-dc4a220f6123', 'fernverkehr:IR70', '2026-12-09', '8502204', '8505000'),
  ('5196cfe4-d91c-56b4-85ee-5f7ce8339dff', 'fernverkehr:IR15', '2026-12-11', '8505000', '8507000'),
  ('a63229c3-1b79-5507-8c5e-50d90e376887', 'fernverkehr:IR15', '2026-12-11', '8507000', '8505000'),
  ('7996fe88-a25c-5a11-a1b3-5c775d356547', 'fernverkehr:IR75', '2026-12-12', '8505000', '8503000'),
  ('74e701c8-9b75-58af-a947-0bc43aef6e63', 'fernverkehr:IR36', '2026-12-12', '8503000', '8500010'),
  ('c2455e3d-10a8-5451-aeae-b8a38bbbac1f', 'fernverkehr:IC6', '2026-12-12', '8500010', '8507000'),
  ('06c745fd-aee2-5ad5-8ed3-13539067b9ad', 'fernverkehr:IR15', '2026-12-12', '8507000', '8505000'),
  ('fec7739e-c5e8-5514-b8cf-46dc23a2b29a', 's-bahn-luzern:S1', '2026-12-14', '8505000', '8502202'),
  ('dae1ee4e-ff64-5599-b567-224c2f7eb7e1', 'fernverkehr:IR75', '2026-12-15', '8505000', '8503000'),
  ('52fbeb74-3724-59d5-883b-56c3d108db11', 'fernverkehr:IC81', '2026-12-15', '8503000', '8507000'),
  ('0a83f269-3103-53b7-b3ce-ce99d593a74a', 's-bahn-bern:S9', '2026-12-15', '8507000', '8508055'),
  ('a80c0ba3-e58d-5ebe-b110-1745b602de57', 's-bahn-bern:S31', '2026-12-15', '8504410', '8504300'),
  ('f67943ef-0293-505b-9f61-5901b38b1418', 'fernverkehr:IC5', '2026-12-15', '8504300', '8500218'),
  ('661664cc-13a3-56c0-8516-7e24490769e0', 'fernverkehr:IR27', '2026-12-15', '8500218', '8505000'),
  ('6351cd8f-85b4-5c8b-b122-e60bbd2fe723', 'fernverkehr:IR70', '2026-12-17', '8505000', '8503000'),
  ('95af2ac5-2563-5b7f-a0fb-57ad96081580', 'fernverkehr:IC5', '2026-12-17', '8503000', '8503016'),
  ('1dbb5a43-0764-5a10-ac70-7a56375115da', 'fernverkehr:IR75', '2026-12-22', '8503016', '8505000'),
  ('f0f5fd06-a733-58d1-b05e-b06f39de3c76', 'fernverkehr:IR15', '2026-12-24', '8505000', '8507000'),
  ('7fe48294-1011-5532-9beb-86f4da33d4fb', 's-bahn-bern:S9', '2026-12-24', '8507000', '8508055'),
  ('0a219bf2-f746-5797-bb86-745c8b5c9444', 's-bahn-bern:S9', '2026-12-26', '8508055', '8507000'),
  ('f3bbdc63-c38f-51f9-b04a-f913d406a0a0', 'fernverkehr:IR15', '2026-12-26', '8507000', '8505000'),
  ('78d0b060-b567-5993-8110-0923c73eedc2', 'fernverkehr:IR70', '2026-12-27', '8505000', '8503000'),
  ('0d138366-2397-573b-992c-bbdfbd0ab376', 'fernverkehr:IC5', '2026-12-27', '8503000', '8503016'),
  ('1b6c890d-db6e-5b1d-873b-8791cfdf5fb4', 's-bahn-zuerich:S2', '2026-12-30', '8503016', '8503000'),
  ('a396a779-c003-54b6-ad67-6836f0157e77', 'fernverkehr:IR75', '2026-12-30', '8503000', '8505000'),
  ('d44554e1-0a05-5008-a4e5-0b07f3e9b09a', 'fernverkehr:IR15', '2026-12-31', '8505000', '8507000'),
  ('9ecff5ff-030f-53ee-b0d5-3fa62076fa20', 's-bahn-bern:S9', '2026-12-31', '8507000', '8508055')
on conflict (id) do nothing;

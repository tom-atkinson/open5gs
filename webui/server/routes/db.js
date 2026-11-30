const express = require('express');
const router = express.Router();

const restify = require('express-restify-mongoose');
const requireAdmin = require('../middleware/admin');

const Subscriber = require('../models/subscriber');

restify.serve(router, Subscriber, {
  prefix: '',
  version: '',
  idProperty: 'imsi'
});

const Profile = require('../models/profile');

restify.serve(router, Profile, {
  prefix: '',
  version: ''
});

const Account = require('../models/account');

const accountRouter = express.Router();

accountRouter.use(requireAdmin);

restify.serve(accountRouter, Account, {
  prefix: '',
  version: '',
  idProperty: 'username'
});

router.use(accountRouter);

module.exports = router;

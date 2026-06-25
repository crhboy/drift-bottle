const express = require('express');
const path = require('path');
const pagesRouter = require('./routes/pages');
const bottlesRouter = require('./routes/bottles');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.urlencoded({extended:true}));
app.use(express.json());
app.use(express.static(path.join(__dirname,'..','public')));

app.set('view engine','ejs');
app.set('views',path.join(__dirname,'views'));

app.use('/',pagesRouter);
app.use('/api',bottlesRouter);

const emoji = String.fromCodePoint(0x1F30A);
app.listen(PORT,()=>{console.log(emoji + ' 漂流瓶应用已启动: http://localhost:' + PORT);});

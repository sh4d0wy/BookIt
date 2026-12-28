import chalk from "chalk";
import type { NextFunction, Request, Response } from "express";

//Every request gets a short morgan style line, failed ones also get JSON with the details
export function requestLogger(req:Request,res:Response,next:NextFunction){
    const start = performance.now();
    //path leaves out the query string, which can contain tokens
    const { method, path } = req;

    //close fires for every request, finish would miss clients that disconnect early
    res.on("close",()=>{
        const ms = Number((performance.now() - start).toFixed(3));
        const status = res.statusCode;
        const completed = res.writableFinished;

        if(completed && status < 400){
            console.log(chalk.green(`${method} ${path} ${status} ${ms} ms - ${res.get("content-length") ?? "-"}`));
            return;
        }
        console.log(chalk.red(`${method} ${path} ${status} ${ms} ms - ${res.get("content-length") ?? "-"}`));

        console.error(chalk.red(
            JSON.stringify({
             time:new Date().toISOString(), 
             method, 
             path, 
             status, 
             ms, 
             completed 
        }))
    );
    });
    next();
}
